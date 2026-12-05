// Moves the specular pool inside a pane so it follows the pointer, and reads as
// glass catching a hand-held light rather than a fixed studio sheen.
//
// Only the pool moves. The rim lights and the interior hairline stay anchored,
// because those belong to the pane's physical edges; dragging them around would
// make the whole card look like a sticker tilting, not like light.
//
// The pool is a real element (`.card-light`, one per pane) rather than a
// custom property consumed by `.card::before`. That earlier version wrote
// `--light-x/--light-y` on the card every frame, and because an unregistered
// custom property inherits, every write invalidated style for the card and all
// of its children. Measured on this page at 4x CPU throttle: 198 style
// recalculations and 422ms of style work across a 2.5s pointer sweep. Writing
// `transform` on one promoted element instead keeps the work on the compositor.

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

// The page is laid out with a fractional `zoom` on <html> (see base.css), so
// CSS lengths render at that fraction of their numeric value while pointer and
// bounding-box numbers stay in real pixels. Divide by this before writing any
// length into CSS.
//
// Read from documentElement specifically: `zoom` does not inherit as a computed
// value, so getComputedStyle(card).zoom reports 1 on every descendant even
// while the document is visually scaled. Reading it once per layout change is
// enough; asking for it per frame forces a style flush per frame.
const readScale = () => {
  const raw = parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(raw) && raw > 0 ? raw : 1;
};

export function attachCursorLight(root = document) {
  const fine = window.matchMedia(FINE_POINTER);
  const calm = window.matchMedia(REDUCED_MOTION);
  if (!fine.matches || calm.matches) return () => {};

  let frame = 0;
  let pending = null;
  let scale = readScale();
  // Card geometry only changes on layout, so it is measured once per hover and
  // thrown away when the page scrolls or resizes. getBoundingClientRect() per
  // frame was a forced layout in the middle of the pointer stream.
  let rects = new WeakMap();
  const lights = new WeakMap();
  let lastCard = null;
  let lastX = -1;
  let lastY = -1;

  const lightFor = (card) => {
    let light = lights.get(card);
    if (light === undefined) {
      light = card.querySelector(':scope > .card-light');
      lights.set(card, light);
    }
    return light;
  };

  const rectFor = (card) => {
    let rect = rects.get(card);
    if (!rect) {
      rect = card.getBoundingClientRect();
      rects.set(card, rect);
    }
    return rect;
  };

  const place = (light, rect, x, y) => {
    // `translate(-50%, -50%)` is the pool's own half-size, so the radius never
    // has to be measured in JS and the identity pane can keep its own value.
    light.style.transform =
      `translate3d(${((x - rect.left) / scale).toFixed(1)}px, ${((y - rect.top) / scale).toFixed(1)}px, 0)` +
      ' translate(-50%, -50%)';
  };

  const apply = () => {
    frame = 0;
    if (!pending) return;
    const { card, x, y } = pending;
    pending = null;
    const rect = rectFor(card);
    if (!rect.width || !rect.height) return;
    const light = lightFor(card);
    if (!light) return;
    place(light, rect, x, y);
  };

  const cardOf = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    return target ? target.closest('.card') : null;
  };

  const onMove = (event) => {
    const card = cardOf(event);
    if (!card) {
      if (lastCard) {
        lightFor(lastCard)?.classList.remove('is-on');
        lastCard = null;
      }
      return;
    }

    if (card !== lastCard) {
      if (lastCard) lightFor(lastCard)?.classList.remove('is-on');
      lastCard = card;
      rects.delete(card); // the pane may have moved since the last visit
      const light = lightFor(card);
      if (light) {
        // Seed the position before the fade-in, or the pool would arrive from
        // wherever the pointer last left this pane.
        place(light, rectFor(card), event.clientX, event.clientY);
        light.classList.add('is-on');
      }
    } else if (Math.abs(event.clientX - lastX) < 0.5 && Math.abs(event.clientY - lastY) < 0.5) {
      return;
    }

    lastX = event.clientX;
    lastY = event.clientY;
    pending = { card, x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(apply);
  };

  // Leaving a pane must extinguish its light rather than freezing it mid-surface,
  // which would leave a stale hotspot behind.
  const onOut = (event) => {
    const card = cardOf(event);
    if (!card) return;
    const to = event.relatedTarget;
    if (to instanceof Node && card.contains(to)) return;
    lightFor(card)?.classList.remove('is-on');
    if (card === lastCard) lastCard = null;
  };

  const invalidate = () => {
    rects = new WeakMap();
  };
  const onResize = () => {
    scale = readScale();
    invalidate();
  };

  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('pointerout', onOut, { passive: true });
  window.addEventListener('scroll', invalidate, { passive: true });
  window.addEventListener('resize', onResize);

  return () => {
    if (frame) cancelAnimationFrame(frame);
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('pointerout', onOut);
    window.removeEventListener('scroll', invalidate);
    window.removeEventListener('resize', onResize);
    if (lastCard) lightFor(lastCard)?.classList.remove('is-on');
    document.querySelectorAll('.card-light.is-on').forEach((light) => light.classList.remove('is-on'));
  };
}
