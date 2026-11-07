// Clicks through every control the page ships and asserts that the things the
// optimisation touched still work: the board reorder, the case dialog, the theme
// toggle, the copy-to-clipboard toast, keyboard focus, and the tier switches.
//
//   node tools/smoke.mjs http://localhost:5205/

const [, , target = 'http://localhost:5205/'] = process.argv;
const PORT = 9333;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageErrors = [];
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
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        this.consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
      }
      if (message.method === 'Runtime.exceptionThrown') {
        this.pageErrors.push(message.params.exceptionDetails.exception?.description ?? 'exception');
      }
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
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? 'page threw');
    }
    return result.result.value;
  }

  async click(selector) {
    const point = await this.evaluate(`
      (() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      })()
    `);
    if (!point) throw new Error(`no element for ${selector}`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await this.send('Input.dispatchMouseEvent', { type, x: point.x, y: point.y, button: 'left', clickCount: 1, buttons: type === 'mousePressed' ? 1 : 0 });
    }
    await sleep(220);
  }

  async key(key, code = key, windowsVirtualKeyCode = 0) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
    await sleep(200);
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
await cdp.send('Log.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
};

await cdp.send('Page.navigate', { url: target });
await sleep(1600);

const boot = await cdp.evaluate(`
  ({
    quality: document.documentElement.dataset.quality,
    theme: document.documentElement.dataset.theme,
    cards: document.querySelectorAll('.card').length,
    lights: document.querySelectorAll('.card-light').length,
    ring: !!document.querySelector('.cursor-ring'),
    customCursor: document.documentElement.classList.contains('has-custom-cursor'),
    particles: !!document.querySelector('.particles'),
  })
`);
check('boots with a tier', ['high', 'medium', 'low'].includes(boot.quality), boot.quality);
check('one light per pane', boot.lights === boot.cards - 1, `${boot.lights} lights / ${boot.cards} cards`);
check('pointer ring on high tier', boot.ring && boot.customCursor, JSON.stringify(boot));
check('particle field present', boot.particles);

// Skip link first, on a freshly loaded page: Chromium keeps the sequential
// focus starting point at the last clicked element, so this has to run before
// anything else is clicked, and it must be reachable and visible on focus.
await cdp.key('Tab', 'Tab', 9);
const skipFocused = await cdp.evaluate(`
  (() => {
    const el = document.activeElement;
    return { cls: el.className, top: Math.round(el.getBoundingClientRect().top) };
  })()
`);
check('skip link takes focus', skipFocused.cls === 'skip', JSON.stringify(skipFocused));
check('skip link becomes visible', skipFocused.top >= 0 && skipFocused.top < 80, String(skipFocused.top));

// Board reorder: the nav moves a section to the front and marks it current.
await cdp.click('.nav a[data-tab="contact"]');
const afterNav = await cdp.evaluate(`
  (() => {
    const boards = [...document.querySelectorAll('main > .board')].map((el) => el.id);
    const current = document.querySelector('.nav a[aria-current="true"]');
    return { first: boards[0], current: current?.dataset.tab ?? null, scrollY: Math.round(window.scrollY) };
  })()
`);
check('nav reorders the board', afterNav.first === 'contact', JSON.stringify(afterNav));
check('nav marks the active board', afterNav.current === 'contact', String(afterNav.current));

// Case dialog opens from a project card and closes on Escape.
await cdp.evaluate(`document.querySelector('#work').scrollIntoView({ behavior: 'instant', block: 'start' })`);
await sleep(450);
await cdp.click('#work .link-btn');
let dialogOpen = { open: false, title: '' };
for (let attempt = 0; attempt < 10; attempt += 1) {
  dialogOpen = await cdp.evaluate(`
    (() => {
      const dialog = document.querySelector('dialog');
      return { open: dialog.open, title: dialog.querySelector('.dialog-title')?.textContent ?? '' };
    })()
  `);
  if (dialogOpen.open) break;
  await sleep(120);
}
check('case study dialog opens', dialogOpen.open && dialogOpen.title.length > 0, dialogOpen.title);
await cdp.key('Escape', 'Escape', 27);
const dialogClosed = await cdp.evaluate(`!document.querySelector('dialog').open`);
check('dialog closes on Escape', dialogClosed);

// Theme toggle flips the attribute and survives a reload.
const beforeTheme = await cdp.evaluate(`document.documentElement.dataset.theme`);
await cdp.click('#theme-toggle');
const afterTheme = await cdp.evaluate(`
  ({ theme: document.documentElement.dataset.theme, stored: localStorage.getItem('va-theme') })
`);
check('theme toggles', afterTheme.theme !== beforeTheme, `${beforeTheme} -> ${afterTheme.theme}`);
check('theme persists', afterTheme.stored === afterTheme.theme, afterTheme.stored);
await cdp.send('Page.reload');
await sleep(1200);
const reloadedTheme = await cdp.evaluate(`document.documentElement.dataset.theme`);
check('theme survives reload', reloadedTheme === afterTheme.theme, reloadedTheme);

// Copy email: the toast is the feedback, and it must appear without a throw
// even where the clipboard API is refused.
// `scrollIntoView` animates because the page sets scroll-behavior: smooth, so
// the scroll is forced instant first; otherwise the click lands where the
// button used to be.
await cdp.evaluate(`document.querySelector('#contact').scrollIntoView({ behavior: 'instant', block: 'center' })`);
await sleep(500);
await cdp.click('.c-contact .btn');
let toast = { text: '', on: false };
for (let attempt = 0; attempt < 10; attempt += 1) {
  toast = await cdp.evaluate(`
    (() => {
      const el = document.querySelector('.toast');
      return { text: el.textContent.trim(), on: el.classList.contains('is-on') };
    })()
  `);
  if (toast.on) break;
  await sleep(120);
}
check('copy email gives feedback', toast.on && toast.text.length > 0, toast.text);

// Tier overrides: low must drop the blur and the field, high must keep them.
for (const tier of ['medium', 'low', 'high']) {
  await cdp.send('Page.navigate', { url: `${target}?quality=${tier}` });
  await sleep(1200);
  const state = await cdp.evaluate(`
    (() => {
      const card = document.querySelector('.card');
      const style = getComputedStyle(card);
      return {
        tier: document.documentElement.dataset.quality,
        backdrop: style.backdropFilter || style.webkitBackdropFilter,
        particles: getComputedStyle(document.querySelector('.particles')).display,
        ring: document.querySelector('.cursor-ring') ? 'present' : 'absent',
        light: getComputedStyle(document.querySelector('.card-light')).display,
      };
    })()
  `);
  if (tier === 'low') {
    check('low tier drops the blur', state.backdrop === 'none', state.backdrop);
    check('low tier hides the field', state.particles === 'none', state.particles);
    check('low tier keeps the native pointer', state.ring === 'absent', state.ring);
  }
  if (tier === 'high') {
    check('high tier keeps the blur', /blur/.test(state.backdrop), state.backdrop);
    check('high tier keeps the field', state.particles !== 'none', state.particles);
  }
  if (tier === 'medium') {
    check('medium tier blurs less', /blur\(16px\)/.test(state.backdrop), state.backdrop);
  }
}

check('no console errors', cdp.consoleErrors.length === 0, cdp.consoleErrors.join(' | '));
check('no uncaught exceptions', cdp.pageErrors.length === 0, cdp.pageErrors.join(' | '));

const failures = results.filter((entry) => !entry.pass);
for (const entry of results) {
  console.log(`${entry.pass ? 'PASS' : 'FAIL'}  ${entry.name}${entry.detail ? `  [${entry.detail}]` : ''}`);
}
console.log(`\n${results.length - failures.length}/${results.length} passed`);

socket.close();
process.exit(failures.length ? 1 : 0);
