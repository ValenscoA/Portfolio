// Drives headless Edge over the DevTools protocol and reports what this page's
// optimisation work is judged on. Every number here is measured in the run.
//
//   node tools/perf-probe.mjs http://localhost:5205/ 4
//
// The second argument is the CPU throttle rate, so a desktop can be made to
// behave like a weak laptop. A screencast runs during measurement: a headless
// renderer otherwise produces no frames at all, and "no frames" would read as
// "free". Frame production is what makes the blur and the canvas cost real.

const [, , target = 'http://localhost:5205/', throttleArg = '4', tierArg = 'high'] = process.argv;
const throttle = Number(throttleArg);
// Pinning the tier matters as much as pinning the CPU rate: the page demotes
// itself when it cannot hold its frame budget, and a probe that lets that happen
// halfway through is measuring two different builds.
const url = `${target}${target.includes('?') ? '&' : '?'}quality=${tierArg}`;
const PORT = 9333;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url, tries = 80) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      /* endpoint not up yet */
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

  async waitFor(method, timeout = 20000) {
    const started = Date.now();
    for (;;) {
      const index = this.events.findIndex((entry) => entry.method === method);
      if (index >= 0) {
        const [event] = this.events.splice(index, 1);
        return event.params;
      }
      if (Date.now() - started > timeout) throw new Error(`timed out waiting for ${method}`);
      await sleep(20);
    }
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? 'page threw');
    }
    return result.result.value;
  }
}

const targets = await fetchJson(`http://127.0.0.1:${PORT}/json/list`);
const page = targets.find((entry) => entry.type === 'page');
if (!page) throw new Error('no page target; start tools/headless.ps1 first');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const cdp = new Cdp(socket);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Network.enable');
await cdp.send('Performance.enable');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 2,
  mobile: false,
});
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `
    window.__probe = { longTasks: [], lcp: 0, cls: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__probe.longTasks.push(Math.round(entry.duration));
    }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) {
        window.__probe.lcp = Math.round(last.startTime);
        const el = last.element;
        window.__probe.lcpElement = el
          ? el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ').join('.') : '') +
            (el.currentSrc ? ' ' + el.currentSrc.split('/').pop() : '')
          : 'unknown';
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__probe.cls += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  `,
});

await cdp.send('Page.navigate', { url });
await sleep(1800);

const navigation = await cdp.evaluate(`
  (() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      ttfb: Math.round(nav.responseStart),
      domInteractive: Math.round(nav.domInteractive),
      domComplete: Math.round(nav.domComplete),
      loadEnd: Math.round(nav.loadEventEnd),
    };
  })();
`);

const bytes = cdp.events
  .filter((event) => event.method === 'Network.loadingFinished')
  .reduce((total, event) => total + (event.params.encodedDataLength ?? 0), 0);
const requestCount = cdp.events.filter((event) => event.method === 'Network.requestWillBeSent').length;
const failed = cdp.events
  .filter((event) => event.method === 'Network.loadingFailed')
  .map((event) => event.params.errorText);

const metricsSnapshot = async () => {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const pick = (name) => metrics.find((entry) => entry.name === name)?.value ?? 0;
  return {
    task: pick('TaskDuration'),
    script: pick('ScriptDuration'),
    layout: pick('LayoutDuration'),
    style: pick('RecalcStyleDuration'),
    layouts: pick('LayoutCount'),
    styles: pick('RecalcStyleCount'),
  };
};

const traceWindow = async (run) => {
  await cdp.send('Tracing.start', {
    categories: ['devtools.timeline', 'blink', 'cc', 'gpu'].join(','),
    transferMode: 'ReturnAsStream',
  });
  const before = await metricsSnapshot();
  const startFrames = cdp.frames;
  const startedAt = Date.now();
  await run();
  const elapsedMs = Date.now() - startedAt;
  const after = await metricsSnapshot();
  const completePromise = cdp.waitFor('Tracing.tracingComplete');
  await cdp.send('Tracing.end');
  const { stream } = await completePromise;

  // IO.read hands back plain JSON text here (base64Encoded: false), not the
  // base64 the protocol advertises for file handles; trust the flag, not the doc.
  const chunks = [];
  for (;;) {
    const chunk = await cdp.send('IO.read', { handle: stream, size: 8 * 1024 * 1024 });
    if (chunk.data) {
      chunks.push(chunk.base64Encoded ? Buffer.from(chunk.data, 'base64').toString('utf8') : chunk.data);
    }
    if (chunk.eof) break;
  }
  await cdp.send('IO.close', { handle: stream });

  const events = JSON.parse(chunks.join('') || '{}').traceEvents ?? [];
  const totals = {};
  for (const event of events) {
    if (event.ph !== 'X' || !event.dur) continue;
    const bucket = {
      RasterTask: 'raster',
      Paint: 'paint',
      Layout: 'layout',
      UpdateLayoutTree: 'style',
      CompositeLayers: 'composite',
      FireAnimationFrame: 'raf',
      FunctionCall: 'js',
      TimerFire: 'timer',
      UpdateLayer: 'layer',
      PrePaint: 'prepaint',
      GPUTask: 'gpu',
      DecodeImage: 'decode',
    }[event.name];
    if (!bucket) continue;
    totals[bucket] = (totals[bucket] ?? 0) + event.dur / 1000;
  }

  const seconds = elapsedMs / 1000;
  return {
    elapsedMs,
    framesDrawn: cdp.frames - startFrames,
    mainThreadPct: Number((((after.task - before.task) / seconds) * 100).toFixed(1)),
    scriptMs: Math.round((after.script - before.script) * 1000),
    styleMs: Math.round((after.style - before.style) * 1000),
    layoutMs: Math.round((after.layout - before.layout) * 1000),
    styleRecalcs: Math.round(after.styles - before.styles),
    layouts: Math.round(after.layouts - before.layouts),
    trace: Object.fromEntries(
      Object.entries(totals).map(([key, value]) => [key, Math.round(value)]),
    ),
  };
};

const rafWindow = (ms) => cdp.evaluate(`
  new Promise((resolve) => {
    const deltas = [];
    let last = performance.now();
    const stop = last + ${ms};
    const tick = (now) => {
      deltas.push(+(now - last).toFixed(2));
      last = now;
      if (now < stop) requestAnimationFrame(tick);
      else {
        const sorted = [...deltas].sort((a, b) => a - b);
        resolve({
          frames: deltas.length,
          fps: +(1000 / (deltas.reduce((s, v) => s + v, 0) / deltas.length)).toFixed(1),
          p95: sorted[Math.floor(sorted.length * 0.95)],
          worst: sorted.at(-1),
        });
      }
    };
    requestAnimationFrame(tick);
  });
`);

await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 20, maxWidth: 720, maxHeight: 450 });
await sleep(800);

let idleRaf = null;
const idleTrace = await traceWindow(async () => {
  idleRaf = await rafWindow(3000);
});

const heroBox = await cdp.evaluate(`
  (() => {
    const r = document.querySelector('.c-hero').getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  })();
`);

const hoverTrace = await traceWindow(async () => {
  for (let step = 0; step < 90; step += 1) {
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(heroBox.x + 60 + ((heroBox.w - 120) * (step % 45)) / 45),
      y: Math.round(heroBox.y + 60 + ((heroBox.h - 120) * ((step % 30) / 30))),
      buttons: 0,
    });
    await sleep(16);
  }
});

const scrollTrace = await traceWindow(async () => {
  await cdp.evaluate(`
    new Promise((resolve) => {
      let y = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const step = () => {
        y += 40;
        window.scrollTo(0, y);
        if (y < max) requestAnimationFrame(step);
        else resolve(max);
      };
      requestAnimationFrame(step);
    });
  `);
});

await cdp.send('Page.stopScreencast');
const heap = await cdp.send('Runtime.getHeapUsage');
const probe = await cdp.evaluate('window.__probe');
const layers = await cdp.evaluate(`
  (() => {
    const cards = [...document.querySelectorAll('.card')];
    const styles = cards.map((card) => getComputedStyle(card));
    return {
      cards: cards.length,
      withBackdrop: styles.filter((s) => s.backdropFilter && s.backdropFilter !== 'none').length,
      quality: document.documentElement.dataset.quality ?? 'unset',
      particleFrames: window.__particleFrames ?? null,
    };
  })();
`);

console.log(JSON.stringify({
  target,
  throttle,
  quality: layers.quality,
  cards: layers.cards,
  cardsWithBackdrop: layers.withBackdrop,
  transferredKB: Math.round(bytes / 1024),
  requests: requestCount,
  failedRequests: failed,
  navigation,
  lcpMs: probe.lcp,
  lcpElement: probe.lcpElement,
  cls: Number(probe.cls.toFixed(4)),
  longTasks: probe.longTasks,
  heapMB: Number((heap.usedSize / 1048576).toFixed(1)),
  idleRaf,
  idle: idleTrace,
  hover: hoverTrace,
  scroll: scrollTrace,
}, null, 2));

socket.close();
process.exit(0);

