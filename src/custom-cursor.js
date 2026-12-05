// Replaces the native mouse pointer with a circle that tracks it and a short
// trail of ghosts that chase the circle and fade out when the pointer stops.
//
// The native cursor is hidden from JS rather than from the stylesheet alone:
// the `has-custom-cursor` class is only added once this module has actually
// built its element, so a script failure or a blocked bundle leaves the real
// arrow in place instead of leaving the page with no pointer at all.
//
// Gated to fine pointers. On touch there is no hover to track and the ring
// would either never appear or stick after a tap, so it never initialises.
//
// Position is written at most once per frame, not once per pointer event: a
// mouse can report 1000 times a second, and each write on a `difference`
// blended element costs a composite. Hit-testing is only redone when the
// element under the pointer changes, because `closest()` on every move is pure
// waste while the pointer crosses one card.

import { currentTier } from './quality.js';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const TRAIL_COUNT = 4;
const TRAIL_EASE = 0.34;
const TRAIL_SETTLE = 0.3;

export function attachCustomCursor() {
  const fine = window.matchMedia(FINE_POINTER);
  if (!fine.matches) return () => {};
  if (document.querySelector('.cursor-ring')) return () => {};

  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');
  const dot = document.createElement('span');
  dot.className = 'cursor-dot';
  ring.appendChild(dot);

  // Ghost dots are progressively smaller and fainter, written once here so the
  // count and the visual falloff live in the same place instead of being
  // duplicated across eight CSS rules. They are skipped under reduced motion:
  // the ring itself is still useful, the motion is not.
  const calm = window.matchMedia(REDUCED_MOTION);
  let trail = null;
  const ghosts = [];
  if (!calm.matches && currentTier() === 'high') {
    trail = document.createElement('div');
    trail.className = 'cursor-trail';
    trail.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      const ghost = document.createElement('span');
      ghost.className = 'cursor-trail-dot';
      const t = i / (TRAIL_COUNT - 1);
      const size = 7 - 4.5 * t;
      ghost.style.width = `${size}px`;
      ghost.style.height = `${size}px`;
      ghost.style.opacity = String(0.26 * (1 - t) ** 1.4 + 0.03);
      trail.appendChild(ghost);
      ghosts.push({ el: ghost, x: -100, y: -100 });
    }
  }

  document.body.appendChild(ring);
  if (trail) document.body.appendChild(trail);

  const html = document.documentElement;
  html.classList.add('has-custom-cursor');

  // A dialog opened with showModal() enters the top layer, which paints above
  // every z-index in the document, so a ring parked on <body> lands behind it
  // and its backdrop. Moving the ring into the open dialog puts it back on top;
  // `position: fixed` still resolves against the viewport there, so it is not
  // clipped to the dialog box.
  const reparent = () => {
    const host = document.querySelector('dialog[open]') || document.body;
    if (ring.parentNode !== host) host.appendChild(ring);
    if (trail && trail.parentNode !== host) host.appendChild(trail);
  };
  const dialogWatch = new MutationObserver(reparent);
  dialogWatch.observe(html, { subtree: true, attributes: true, attributeFilter: ['open'] });
  // Covers attaching while a case study is already open, e.g. when the quality
  // tier promotes back to high with the dialog up.
  reparent();

  let visible = false;
  let hot = false;
  let lastTarget = null;
  let lastX = -100;
  let lastY = -100;
  let queued = false;
  let frame = 0;
  let lastPaint = 0;
  let trailOn = false;

  // The page carries a fractional `zoom` on <html>, so CSS lengths are scaled
  // by that factor while pointer coordinates are reported in real viewport
  // pixels. Writing clientX straight into a transform therefore lands the ring
  // at that ratio of the pointer's position — an offset that grows toward the
  // edges of the screen. Reading the used zoom and dividing cancels it exactly.
  const readScale = () => {
    const raw = parseFloat(getComputedStyle(document.documentElement).zoom);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  };
  let scale = readScale();

  const placeGhost = (ghost) => {
    ghost.el.style.transform =
      `translate3d(${ghost.x / scale}px, ${ghost.y / scale}px, 0) translate(-50%, -50%)`;
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };

  // A burst starts at the pointer, not where the ghosts were left last time:
  // the trail has faded by then, and easing in from a stale point would draw a
  // streak across the page the moment the pointer moves again.
  const revealTrail = () => {
    if (!trail || trailOn) return;
    for (const ghost of ghosts) {
      ghost.x = lastX;
      ghost.y = lastY;
      placeGhost(ghost);
    }
    trail.classList.add('is-visible');
    trailOn = true;
  };

  const concealTrail = () => {
    if (!trail || !trailOn) return;
    trailOn = false;
    trail.classList.remove('is-visible');
  };

  const paint = (now) => {
    frame = 0;
    if (queued) {
      queued = false;
      // translate3d keeps this on the compositor; writing left/top every move
      // would force layout for the whole page on each pointer event.
      ring.style.transform = `translate3d(${lastX / scale}px, ${lastY / scale}px, 0)`;
    }

    if (!trailOn) return;

    // A frame delta, not a fixed step: a 120Hz display would otherwise retire
    // the trail in half the time. Clamped so a backgrounded tab cannot make a
    // ghost jump the whole way to the pointer on its first frame back.
    const dt = lastPaint ? Math.min(now - lastPaint, 64) : 16.7;
    lastPaint = now;
    const ease = 1 - (1 - TRAIL_EASE) ** (dt / 16.7);

    let settled = true;
    let x = lastX;
    let y = lastY;
    for (const ghost of ghosts) {
      ghost.x += (x - ghost.x) * ease;
      ghost.y += (y - ghost.y) * ease;
      if (Math.abs(x - ghost.x) > TRAIL_SETTLE || Math.abs(y - ghost.y) > TRAIL_SETTLE) {
        settled = false;
      }
      placeGhost(ghost);
      x = ghost.x;
      y = ghost.y;
    }

    if (settled) {
      // Caught up: let the CSS fade retire the dots instead of leaving eight
      // rings stacked under the pointer.
      concealTrail();
      lastPaint = 0;
    } else {
      schedule();
    }
  };

  const onResize = () => {
    scale = readScale();
    // Ghost transforms carry the old scale; keep them out of sight until the
    // next movement rewrites them at the new one.
    concealTrail();
    lastPaint = 0;
    queued = true;
    schedule();
  };

  const show = () => {
    if (visible) return;
    visible = true;
    ring.classList.add('is-visible');
  };

  const hide = () => {
    if (!visible) return;
    visible = false;
    hot = false;
    lastTarget = null;
    concealTrail();
    lastPaint = 0;
    ring.classList.remove('is-visible', 'is-hot');
  };

  // Anything the user can click gets a larger ring, so the circle reports
  // "this is a target" instead of just decorating the pointer.
  const INTERACTIVE = 'a, button, [role="button"], input, select, textarea, summary, label';

  const onMove = (event) => {
    if (event.pointerType === 'touch') return;
    lastX = event.clientX;
    lastY = event.clientY;
    queued = true;
    schedule();
    show();
    revealTrail();

    if (event.target !== lastTarget) {
      lastTarget = event.target;
      const target = event.target instanceof Element ? event.target : null;
      const nextHot = !!(target && target.closest(INTERACTIVE));
      if (nextHot !== hot) {
        hot = nextHot;
        ring.classList.toggle('is-hot', hot);
      }
    }
  };

  const onDown = () => ring.classList.add('is-down');
  const onUp = () => ring.classList.remove('is-down');

  // pointerout with no relatedTarget means the pointer left the window
  // entirely, which is different from moving between elements.
  const onOut = (event) => {
    if (!event.relatedTarget) hide();
  };

  const onBlur = () => hide();

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointerout', onOut, { passive: true });
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);

  // The ring lives outside React's tree, so it is independent of re-renders.
  return () => {
    if (frame) cancelAnimationFrame(frame);
    dialogWatch.disconnect();
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointerout', onOut);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('resize', onResize);
    html.classList.remove('has-custom-cursor');
    ring.remove();
    if (trail) trail.remove();
  };
}
