// A/B of the rendering tiers over a fixed wall-clock window, so the numbers
// answer the actual question: does the cheaper look buy frames on a slow
// renderer?
//
//   node tools/tier-ab.mjs http://localhost:5205/ 6
//
// The second argument is the CPU throttle rate. Frame production is forced with
// a screencast, because a headless renderer that nobody is watching draws
// nothing and would report a perfect score.

const [, , target = 'http://localhost:5205/', throttleArg = '6'] = process.argv;
const throttle = Number(throttleArg);
const PORT = 9333;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url, tries = 80) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error(`CDP endpoint never answered: ${url}`);
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.frames = 0;
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const entry = this.pending.get(message.id);
        if (!entry) return;
        this.pending.delete(message.id);
        if (message.error) entry.reject(new Error(message.error.message));
        else entry.resolve(message.result);
        return;
      }
      if (message.method === 'Page.screencastFrame') {
        this.frames += 1;
        this.send('Page.screencastFrameAck', { sessionId: message.params.sessionId }).catch(() => {});
        return;
      }
      this.events.push(message);
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'page threw');
    return result.result.value;
  }

  async metrics() {
    const { metrics } = await this.send('Performance.getMetrics');
    const pick = (name) => metrics.find((entry) => entry.name === name)?.value ?? 0;
    return {
      task: pick('TaskDuration'),
      style: pick('RecalcStyleDuration'),
      layout: pick('LayoutDuration'),
      scripts: pick('ScriptDuration'),
      recalcs: pick('RecalcStyleCount'),
    };
  }
}

const list = await fetchJson(`http://127.0.0.1:${PORT}/json/list`);
const page = list.find((entry) => entry.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const cdp = new Cdp(socket);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Performance.enable');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });

const windows = [];

for (const tier of ['high', 'medium', 'low']) {
  await cdp.send('Page.navigate', { url: `${target}?quality=${tier}` });
  await sleep(1800);
  const applied = await cdp.evaluate('document.documentElement.dataset.quality');
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 15, maxWidth: 720, maxHeight: 450 });
  await sleep(700);

  // Idle window: only the page's own animation is running.
  let before = await cdp.metrics();
  let startFrames = cdp.frames;
  const idleStart = Date.now();
  await sleep(2500);
  const idleMs = Date.now() - idleStart;
  let after = await cdp.metrics();
  const idle = {
    frames: cdp.frames - startFrames,
    mainThreadPct: Number((((after.task - before.task) / (idleMs / 1000)) * 100).toFixed(1)),
    scriptMs: Math.round((after.scripts - before.scripts) * 1000),
  };

  // Scroll window: the same scripted scroll at every tier, fixed duration so the
  // frames can be compared directly. `scroll-behavior: auto` is forced for the
  // duration: with smooth scrolling on, each tier would animate for a different
  // length of time and the frame counts would not describe the same work.
  await cdp.evaluate(`window.scrollTo({ top: 0, behavior: 'instant' }); document.documentElement.style.scrollBehavior = 'auto'`);
  await sleep(300);
  before = await cdp.metrics();
  startFrames = cdp.frames;
  const scrollStart = Date.now();
  const scrolled = await cdp.evaluate(`
    new Promise((resolve) => {
      const stop = performance.now() + 2500;
      let y = 0;
      let ticks = 0;
      const step = () => {
        ticks += 1;
        y += 28;
        window.scrollTo(0, y);
        if (performance.now() < stop) requestAnimationFrame(step);
        else resolve({ y: Math.round(window.scrollY), ticks });
      };
      requestAnimationFrame(step);
    })
  `);
  const scrollMs = Date.now() - scrollStart;
  after = await cdp.metrics();
  const scroll = {
    rafTicks: scrolled.ticks,
    rafPerSecond: Number(((scrolled.ticks / scrollMs) * 1000).toFixed(1)),
    frames: cdp.frames - startFrames,
    mainThreadPct: Number((((after.task - before.task) / (scrollMs / 1000)) * 100).toFixed(1)),
    styleMs: Math.round((after.style - before.style) * 1000),
    recalcs: Math.round(after.recalcs - before.recalcs),
    reachedY: scrolled.y,
  };
  await cdp.evaluate(`document.documentElement.style.scrollBehavior = ''`);

  // Hover window: a pointer sweep across the hero pane.
  const box = await cdp.evaluate(`
    (() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const r = document.querySelector('.c-hero').getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    })()
  `);
  await sleep(400);
  before = await cdp.metrics();
  startFrames = cdp.frames;
  const hoverStart = Date.now();
  // A rAF counter runs alongside the pointer sweep, so "how smooth was this"
  // is answered by the page's own frame clock rather than by screencast frames.
  const ticker = cdp.evaluate(`
    new Promise((resolve) => {
      const stop = performance.now() + 2200;
      let ticks = 0;
      const step = () => {
        ticks += 1;
        if (performance.now() < stop) requestAnimationFrame(step);
        else resolve(ticks);
      };
      requestAnimationFrame(step);
    })
  `);
  for (let step = 0; step < 100; step += 1) {
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(box.x + 40 + ((box.w - 80) * (step % 40)) / 40),
      y: Math.round(box.y + 40 + ((box.h - 80) * ((step % 25) / 25))),
      buttons: 0,
    });
    await sleep(16);
  }
  const hoverTicks = await ticker;
  const hoverMs = Date.now() - hoverStart;
  after = await cdp.metrics();
  const hover = {
    rafTicks: hoverTicks,
    rafPerSecond: Number(((hoverTicks / hoverMs) * 1000).toFixed(1)),
    frames: cdp.frames - startFrames,
    mainThreadPct: Number((((after.task - before.task) / (hoverMs / 1000)) * 100).toFixed(1)),
    styleMs: Math.round((after.style - before.style) * 1000),
    recalcs: Math.round(after.recalcs - before.recalcs),
  };

  await cdp.send('Page.stopScreencast');
  windows.push({ tier: applied, idle, scroll, hover });
  console.log(JSON.stringify(windows.at(-1)));
}

// The watchdog: a device that is fast enough for the hardware hints but cannot
// hold the frame budget has to demote itself. Burning most of every frame for a
// few seconds is exactly that case, and if the tier does not move here, the
// runtime half of the feature is not working.
//
// The URL carries no `?quality=` on purpose: an explicit choice pins the tier
// and switches the watchdog off, so testing it there would prove nothing.
await cdp.send('Page.navigate', { url: target });
await sleep(600);
await cdp.evaluate(`localStorage.removeItem('va-quality')`);
await cdp.send('Page.navigate', { url: target });
await sleep(2000);
const beforeWatchdog = await cdp.evaluate('document.documentElement.dataset.quality');
await cdp.evaluate(`
  new Promise((resolve) => {
    const stop = performance.now() + 7000;
    const burn = () => {
      const frameStart = performance.now();
      while (performance.now() - frameStart < 30) { /* hold the thread */ }
      if (performance.now() < stop) requestAnimationFrame(burn);
      else resolve(true);
    };
    requestAnimationFrame(burn);
  })
`);
const afterWatchdog = await cdp.evaluate(`
  ({ tier: document.documentElement.dataset.quality, stored: localStorage.getItem('va-quality') })
`);
console.log(JSON.stringify({
  watchdog: {
    before: beforeWatchdog,
    after: afterWatchdog.tier,
    persisted: afterWatchdog.stored,
    demoted: beforeWatchdog === 'high' && afterWatchdog.tier !== 'high',
  },
}));

socket.close();
process.exit(0);
