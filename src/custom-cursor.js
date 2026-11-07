// Replaces the native mouse pointer with a circle that tracks it.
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

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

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
  document.body.appendChild(ring);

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

  // The page carries `zoom: 0.9` on <html>, so CSS lengths are scaled by that
  // factor while pointer coordinates are reported in real viewport pixels.
  // Writing clientX straight into a transform therefore lands the ring at
  // 0.9x the pointer's position — a ~10% offset that grows toward the edges of
  // the screen. Reading the used zoom and dividing cancels it exactly.
  const readScale = () => {
    const raw = parseFloat(getComputedStyle(document.documentElement).zoom);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  };
  let scale = readScale();

  const paint = () => {
    frame = 0;
    if (!queued) return;
    queued = false;
    // translate3d keeps this on the compositor; writing left/top every move
    // would force layout for the whole page on each pointer event.
    ring.style.transform = `translate3d(${lastX / scale}px, ${lastY / scale}px, 0)`;
  };

  const onResize = () => {
    scale = readScale();
    queued = true;
    if (!frame) frame = requestAnimationFrame(paint);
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
    if (!frame) frame = requestAnimationFrame(paint);
    show();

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
  };
}
