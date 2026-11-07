// Captures the page at a few sizes, themes and rendering tiers, so a change to
// the glass can be looked at rather than assumed. Files land in tools/shots/.
//
//   node tools/shot.mjs http://localhost:5205/

import { mkdirSync, writeFileSync } from 'node:fs';

const [, , target = 'http://localhost:5205/'] = process.argv;
const PORT = 9333;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const outDir = new URL('./shots/', import.meta.url);
mkdirSync(outDir, { recursive: true });

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const entry = this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id);
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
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
}

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((entry) => entry.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const cdp = new Cdp(socket);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');

// Every shot names its tier in the URL, because a demotion the watchdog saved
// from an earlier run would otherwise decide what the screenshot shows.
const shots = [
  { name: 'desktop-dark-high', width: 1440, height: 900, theme: 'dark', query: '?quality=high' },
  { name: 'desktop-light-high', width: 1440, height: 900, theme: 'light', query: '?quality=high' },
  { name: 'desktop-dark-low', width: 1440, height: 900, theme: 'dark', query: '?quality=low' },
  { name: 'desktop-light-low', width: 1440, height: 900, theme: 'light', query: '?quality=low' },
  { name: 'desktop-dark-medium', width: 1440, height: 900, theme: 'dark', query: '?quality=medium' },
  { name: 'desktop-work-high', width: 1440, height: 900, theme: 'dark', query: '?quality=high', scrollTo: '#work', hoverSelector: '#work .c-project' },
  { name: 'desktop-dialog', width: 1440, height: 900, theme: 'dark', query: '?quality=high', dialog: true },
  { name: 'phone-dark-high', width: 390, height: 844, theme: 'dark', query: '?quality=high' },
  { name: 'phone-light-high', width: 390, height: 844, theme: 'light', query: '?quality=high' },
];

// Prime the tab with the real origin first: localStorage on about:blank is an
// opaque origin, so writing the theme before the first navigation throws.
await cdp.send('Page.navigate', { url: target });
await sleep(800);

for (const shot of shots) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: shot.width,
    height: shot.height,
    deviceScaleFactor: 1,
    mobile: shot.width < 600,
  });
  await cdp.evaluate(`localStorage.setItem('va-theme', ${JSON.stringify(shot.theme)})`);
  await cdp.send('Page.navigate', { url: `${target}${shot.query}` });
  await sleep(1400);
  // Force the tier: the query string only guides the boot script, and a stored
  // tier from a previous run could otherwise win.
  const applied = await cdp.evaluate(`document.documentElement.dataset.quality`);

  if (shot.scrollTo) {
    await cdp.evaluate(`document.querySelector(${JSON.stringify(shot.scrollTo)}).scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(600);
  }
  if (shot.dialog) {
    await cdp.evaluate(`document.querySelector('#work').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(400);
    const point = await cdp.evaluate(`
      (() => {
        const r = document.querySelector('#work .link-btn').getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      })()
    `);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await cdp.send('Input.dispatchMouseEvent', {
        type,
        x: point.x,
        y: point.y,
        button: 'left',
        clickCount: 1,
        buttons: type === 'mousePressed' ? 1 : 0,
      });
    }
    await sleep(600);
  }

  const full = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL(`./shots/${shot.name}.png`, import.meta.url), Buffer.from(full.data, 'base64'));

  // A second frame with the pointer parked over a pane, so the specular pool is
  // in shot and the hover state can be judged rather than assumed.
  const hoverTarget = shot.hoverSelector ?? '.c-hero';
  const point = await cdp.evaluate(`
    (() => {
      const r = document.querySelector(${JSON.stringify(hoverTarget)}).getBoundingClientRect();
      return { x: Math.round(r.left + r.width * 0.4), y: Math.round(r.top + r.height * 0.4) };
    })()
  `);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
  await sleep(400);
  const hover = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL(`./shots/${shot.name}-hover.png`, import.meta.url), Buffer.from(hover.data, 'base64'));

  console.log(`${shot.name}: tier=${applied}`);
}

socket.close();
process.exit(0);
