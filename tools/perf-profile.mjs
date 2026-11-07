// Samples a real CPU profile of the running page and reports self time by
// function, so a regression can be attributed instead of guessed at.
//
//   node tools/perf-profile.mjs http://localhost:5205/ 4 idle
//   node tools/perf-profile.mjs http://localhost:5205/ 4 hover
//   node tools/perf-profile.mjs http://localhost:5205/ 4 idle --hide-canvas

import { writeFileSync } from 'node:fs';

const [, , target = 'http://localhost:5205/', throttleArg = '4', phase = 'idle', ...flags] = process.argv;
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
}

const targets = await fetchJson(`http://127.0.0.1:${PORT}/json/list`);
const page = targets.find((entry) => entry.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const cdp = new Cdp(socket);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 2,
  mobile: false,
});

await cdp.send('Page.navigate', { url: target });
await sleep(2200);

if (flags.includes('--hide-canvas')) {
  await cdp.evaluate(`
    (() => {
      const canvas = document.querySelector('.particles');
      canvas.style.display = 'none';
      window.dispatchEvent(new Event('resize'));
    })()
  `);
  await sleep(400);
}

await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 20, maxWidth: 720, maxHeight: 450 });
await sleep(500);

await cdp.send('Profiler.start');

const started = Date.now();
if (phase === 'hover') {
  const box = await cdp.evaluate(`
    (() => {
      const r = document.querySelector('.c-hero').getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    })();
  `);
  for (let step = 0; step < 120; step += 1) {
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(box.x + 40 + ((box.w - 80) * (step % 40)) / 40),
      y: Math.round(box.y + 40 + ((box.h - 80) * ((step % 25) / 25))),
      buttons: 0,
    });
    await sleep(16);
  }
} else {
  await sleep(3000);
}
const elapsed = Date.now() - started;

const { profile } = await cdp.send('Profiler.stop');
await cdp.send('Page.stopScreencast');

// Self time per frame: a node's hitCount times the sampling interval, which is
// what the sampling profiler reports; the intervals are uneven, so sum the
// timeDeltas that belong to each sample instead.
const byId = new Map(profile.nodes.map((node) => [node.id, node]));
const samples = profile.samples ?? [];
const deltas = profile.timeDeltas ?? [];
const self = new Map();

for (let index = 0; index < samples.length; index += 1) {
  const node = byId.get(samples[index]);
  if (!node) continue;
  const key = `${node.callFrame.functionName || '(anonymous)'} @ ${(node.callFrame.url || '').split('/').pop() || 'native'}:${node.callFrame.lineNumber + 1}`;
  self.set(key, (self.get(key) ?? 0) + (deltas[index] ?? 0) / 1000);
}

const ranked = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
const total = [...self.values()].reduce((sum, value) => sum + value, 0);

console.log(JSON.stringify({
  target,
  throttle,
  phase,
  flags,
  elapsedMs: elapsed,
  sampledMs: Math.round(total),
  busyPct: Number(((total / elapsed) * 100).toFixed(1)),
  top: ranked.map(([fn, ms]) => ({ fn, ms: Math.round(ms), pct: Number(((ms / total) * 100).toFixed(1)) })),
}, null, 2));

if (flags.includes('--dump')) writeFileSync('tools/profile.json', JSON.stringify(profile));
socket.close();
process.exit(0);
