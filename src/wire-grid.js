// The blueprint paper: the hairline grid behind the page, drawn on a canvas so
// it can bend. A CSS gradient can only tile, so the grid was a fixed texture;
// here it is a surface the pointer pulls on.
//
// The pointer is a gravity well, not a bump. Lines inside GRAVITY_RADIUS lean
// toward it, and the pull is capped at a fraction of the distance so a line can
// never be dragged past the cursor and turn inside out. Ripples spawned along
// the pointer's path travel outward as inward-pulling bands, which is what makes
// a fast sweep read as a wake rather than a single dent.
//
// Wires light up near the cursor: while each line is sampled, the segments
// inside the light radius are recorded, then stroked again in graded alpha. The
// light therefore lands on the wire as drawn -- it bends with the geometry --
// and costs a fixed number of stroke calls (one path per alpha step) rather
// than one per segment. The segment buffers are reused across frames, so the
// loop allocates nothing.
//
// The canvas is viewport-fixed. A uniform grid has no landmarks, so anchoring
// it to the viewport is indistinguishable from scrolling it with the document,
// and it removes scroll handling entirely: no listener, no repaint on scroll.
// The layer is painted once and the loop stops as soon as the pointer is gone
// and the last ripple has decayed; idle cost is zero.
//
// Cheap paths are deliberate. Coarse pointers, reduced motion and the low
// quality tier get exactly one static paint: they never enter the loop and
// never get a pointer listener at all.

import { currentTier, onTierChange } from './quality.js';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

// The gravity well: how far the paper is pulled and how far the field reaches.
// 240px is about a hand's width on a laptop screen.
const GRAVITY_RADIUS = 300;
const GRAVITY_AMP = 16;
// A line at distance d may never move more than this fraction of d toward the
// cursor, or it would pass through the centre and read as a fold.
const GRAVITY_CAP = 0.42;
// Margin inside opaque .rail-section boxes so bent wires never tear away from borders.
const OCCLUDE_INSET = 20;

// Ripples: each one is a travelling band, not a filled circle. Width controls
// how many lines join the crest; life is how long the wash takes to fade.
const RIPPLE_SPEED = 265;
const RIPPLE_AMP = 7;
const RIPPLE_WIDTH = 95;
const RIPPLE_LIFE = 1.55;
const MAX_RIPPLES = 6;

// The cursor's light. Radius sets how much of the grid is visibly lit. It is
// drawn as extra strokes over the lit segments of the already-displaced lines,
// so the light cannot detach from the geometry the way a floating radial sprite
// would.
const GLOW_RADIUS = 300;

// Lit segments are grouped into this many alpha steps, so the whole field costs
// a handful of stroke calls instead of one per segment. The steps are narrow
// enough that the ramp reads as continuous.
const GLOW_BUCKETS = 6;
const MAX_SEGMENTS = 12000;

// Sampling step along a line, in CSS pixels. The shortest feature in the field
// is the ripple width (~95px), so 9px is well inside the point where a polyline
// stops reading as a curve.
const SAMPLE = 9;

// Spawning: a ripple per 26px of travel, but no more than one every 55ms, which
// caps the count on a fast mouse before MAX_RIPPLES has to drop anything.
const SPAWN_DIST = 26;
const SPAWN_MS = 55;

// A pointer that stopped moving still leaves a well, but that frame is static.
// After this long with no ripples in flight the loop halts on the last frame.
const REST_AFTER_MS = 90;

const MAX_DPR = 2;

const readTokens = () => {
  const style = getComputedStyle(document.documentElement);
  const cell = parseFloat(style.getPropertyValue('--wire-cell'));
  const majorCell = parseFloat(style.getPropertyValue('--wire-major'));
  return {
    minor: style.getPropertyValue('--wire-line').trim() || 'rgba(0, 0, 0, 0.03)',
    major: style.getPropertyValue('--wire-line-strong').trim() || 'rgba(0, 0, 0, 0.06)',
    glowRgb: style.getPropertyValue('--wire-glow-rgb').trim() || '255, 255, 255',
    glowAlpha: (() => {
      const parsed = parseFloat(style.getPropertyValue('--wire-glow-alpha'));
      return Number.isFinite(parsed) && parsed > 0 ? Math.min(1, parsed) : 0.4;
    })(),
    cell: Number.isFinite(cell) && cell > 4 ? cell : 32,
    majorEvery: Math.max(1, Math.round((Number.isFinite(majorCell) ? majorCell : 160) / (Number.isFinite(cell) && cell > 4 ? cell : 32))),
  };
};

export function attachWireGrid() {
  if (document.querySelector('.wire-grid')) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'wire-grid';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  const fine = window.matchMedia(FINE_POINTER);
  const calm = window.matchMedia(REDUCED_MOTION);

  let tokens = readTokens();
  let width = 0;
  let height = 0;
  let dpr = 1;
  let railLeft = 0;
  let railRight = 0;
  let sectionBands = [];
  let raf = 0;
  let running = false;
  let lastDrawAt = 0;

  const pointer = { x: -1e4, y: -1e4, active: false };
  const ripples = [];
  let spawn = { x: 0, y: 0, t: 0 };

  // Reused across frames: no per-frame allocation for the lit segments.
  const segs = new Float32Array(MAX_SEGMENTS * 4);
  const segBucket = new Uint8Array(MAX_SEGMENTS);
  let segCount = 0;

  const interactive = () => fine.matches && !calm.matches && currentTier() !== 'low';

  const updateLayoutBounds = () => {
    const rail = document.querySelector('.rail');
    if (!rail) {
      railLeft = 0;
      railRight = 0;
      sectionBands = [];
      return;
    }
    const scrollY = window.scrollY;
    const rect = rail.getBoundingClientRect();
    railLeft = rect.left;
    railRight = rect.right;
    const sections = rail.querySelectorAll('.rail-section');
    const nextBands = [];
    for (let i = 0; i < sections.length; i += 1) {
      const r = sections[i].getBoundingClientRect();
      nextBands.push({ topDoc: r.top + scrollY, bottomDoc: r.bottom + scrollY });
    }
    sectionBands = nextBands;
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    updateLayoutBounds();
  };

  const out = [0, 0];

  const displacement = (x, y, seconds, dst) => {
    let dx = 0;
    let dy = 0;

    if (pointer.active) {
      const ox = x - pointer.x;
      const oy = y - pointer.y;
      const d2 = ox * ox + oy * oy;
      if (d2 < GRAVITY_RADIUS * GRAVITY_RADIUS) {
        const d = Math.sqrt(d2);
        if (d > 1) {
          const falloff = 1 - d / GRAVITY_RADIUS;
          const pull = Math.min(GRAVITY_AMP * falloff * falloff * falloff, GRAVITY_CAP * d);
          // Toward the cursor: the negated outward direction.
          dx -= (ox / d) * pull;
          dy -= (oy / d) * pull;
        }
      }
    }

    for (let i = 0; i < ripples.length; i += 1) {
      const ripple = ripples[i];
      const age = seconds - ripple.t0;
      if (age < 0 || age > RIPPLE_LIFE) continue;
      const ox = x - ripple.x;
      const oy = y - ripple.y;
      const d = Math.sqrt(ox * ox + oy * oy) || 0.001;
      const band = (d - RIPPLE_SPEED * age) / RIPPLE_WIDTH;
      const decay = 1 - age / RIPPLE_LIFE;
      const pull = RIPPLE_AMP * (decay * decay) * Math.exp(-band * band);
      dx -= (ox / d) * pull;
      dy -= (oy / d) * pull;
    }

    dst[0] = dx;
    dst[1] = dy;
  };

  // Straight lines are one fillRect per line: no path, no sampling. This is the
  // frame the page settles on, and every non-interactive visit sees only this.
  const drawStraight = () => {
    const cols = Math.ceil(width / tokens.cell) + 1;
    const rows = Math.ceil(height / tokens.cell) + 1;

    for (let i = 0; i < cols; i += 1) {
      ctx.fillStyle = i % tokens.majorEvery === 0 ? tokens.major : tokens.minor;
      ctx.fillRect(Math.round(i * tokens.cell * dpr), 0, 1, canvas.height);
    }
    for (let i = 0; i < rows; i += 1) {
      ctx.fillStyle = i % tokens.majorEvery === 0 ? tokens.major : tokens.minor;
      ctx.fillRect(0, Math.round(i * tokens.cell * dpr), canvas.width, 1);
    }
  };

  // Records a segment's lit contribution into the bucket buffer. Called with
  // the *displaced* endpoints, so the light lands on the wire as drawn.
  const recordSegment = (x1, y1, x2, y2, lit) => {
    if (segCount >= MAX_SEGMENTS) return;
    const i = segCount;
    segs[i * 4] = x1;
    segs[i * 4 + 1] = y1;
    segs[i * 4 + 2] = x2;
    segs[i * 4 + 3] = y2;
    segBucket[i] = lit;
    segCount += 1;
  };

  // Lit fraction for a point, from the same falloff as the gravity well. Squared
  // so the light falls off faster than the pull: the wires lean before they glow.
  const lightAt = (x, y) => {
    if (!pointer.active) return 0;
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= GLOW_RADIUS * GLOW_RADIUS) return 0;
    const f = 1 - Math.sqrt(d2) / GLOW_RADIUS;
    return f * f;
  };

  const strokeGrid = (seconds) => {
    if (railRight <= railLeft) updateLayoutBounds();
    const cell = tokens.cell;
    const cols = Math.ceil(width / cell) + 1;
    const rows = Math.ceil(height / cell) + 1;
    const scrollY = window.scrollY;
    const railOccluded = railRight - railLeft > OCCLUDE_INSET * 2;
    const occLeft = railLeft + OCCLUDE_INSET;
    const occRight = railRight - OCCLUDE_INSET;
    const visibleBands = [];
    if (railOccluded) {
      for (let b = 0; b < sectionBands.length; b += 1) {
        const top = sectionBands[b].topDoc - scrollY + OCCLUDE_INSET;
        const bottom = sectionBands[b].bottomDoc - scrollY - OCCLUDE_INSET;
        if (bottom > top && bottom > 0 && top < height) {
          visibleBands.push({ top, bottom });
        }
      }
    }

    ctx.lineWidth = 1;
    // Half a pixel: a 1px stroke centred on an integer coordinate straddles two
    // pixels at 50% each, which reads visibly fainter than the crisp fillRect
    // frame the page settles on after the pointer leaves.
    const nudge = 0.5;
    segCount = 0;

    for (let i = 0; i < cols; i += 1) {
      const x = i * cell;
      const inRailX = visibleBands.length > 0 && x > occLeft && x < occRight;
      ctx.strokeStyle = i % tokens.majorEvery === 0 ? tokens.major : tokens.minor;
      ctx.beginPath();
      let px = 0;
      let py = 0;
      let first = true;
      let justJumped = false;
      let bandIdx = 0;
      for (let y = 0; y <= height + SAMPLE; y += SAMPLE) {
        if (inRailX) {
          while (bandIdx < visibleBands.length && y >= visibleBands[bandIdx].bottom) {
            bandIdx += 1;
          }
          if (bandIdx < visibleBands.length && y > visibleBands[bandIdx].top) {
            const jumpY = Math.floor(visibleBands[bandIdx].bottom / SAMPLE) * SAMPLE;
            if (jumpY > y) y = jumpY;
            justJumped = true;
            continue;
          }
        }
        displacement(x, y, seconds, out);
        const dx = (x + out[0]) * dpr + nudge;
        const dy = (y + out[1]) * dpr + nudge;
        if (first || justJumped) ctx.moveTo(dx, dy);
        else ctx.lineTo(dx, dy);
        if (!first && !justJumped) {
          const lit = lightAt(x, y);
          if (lit > 0.01) {
            recordSegment(px, py, dx, dy, Math.min(GLOW_BUCKETS - 1, Math.round(lit * (GLOW_BUCKETS - 1))));
          }
        }
        px = dx;
        py = dy;
        first = false;
        justJumped = false;
      }
      ctx.stroke();
    }

    for (let i = 0; i < rows; i += 1) {
      const y = i * cell;
      let jumpRail = false;
      for (let b = 0; b < visibleBands.length; b += 1) {
        if (y > visibleBands[b].top && y < visibleBands[b].bottom) {
          jumpRail = true;
          break;
        }
      }
      ctx.strokeStyle = i % tokens.majorEvery === 0 ? tokens.major : tokens.minor;
      ctx.beginPath();
      let px = 0;
      let py = 0;
      let first = true;
      let justJumped = false;
      for (let x = 0; x <= width + SAMPLE; x += SAMPLE) {
        if (jumpRail && x > occLeft && x < occRight) {
          const jumpX = Math.floor(occRight / SAMPLE) * SAMPLE;
          if (jumpX > x) x = jumpX;
          justJumped = true;
          continue;
        }
        displacement(x, y, seconds, out);
        const dx = (x + out[0]) * dpr + nudge;
        const dy = (y + out[1]) * dpr + nudge;
        if (first || justJumped) ctx.moveTo(dx, dy);
        else ctx.lineTo(dx, dy);
        if (!first && !justJumped) {
          const lit = lightAt(x, y);
          if (lit > 0.01) {
            recordSegment(px, py, dx, dy, Math.min(GLOW_BUCKETS - 1, Math.round(lit * (GLOW_BUCKETS - 1))));
          }
        }
        px = dx;
        py = dy;
        first = false;
        justJumped = false;
      }
      ctx.stroke();
    }
  };

  // The lit segments, stroked again in graded alpha. Drawn as one path per
  // bucket: at most GLOW_BUCKETS stroke calls regardless of how many segments
  // the well covers.
  const drawGlow = () => {
    if (segCount === 0) return;
    ctx.lineCap = 'round';

    // Two passes over the same segments: a wide, faint bloom that makes the
    // wire read as emitting light, then the core. A single stroke could only
    // brighten the line itself, which looks like a highlight, not a glow.
    for (let bucket = 1; bucket < GLOW_BUCKETS; bucket += 1) {
      const alpha = tokens.glowAlpha * (bucket / (GLOW_BUCKETS - 1));
      ctx.beginPath();
      for (let i = 0; i < segCount; i += 1) {
        if (segBucket[i] !== bucket) continue;
        ctx.moveTo(segs[i * 4], segs[i * 4 + 1]);
        ctx.lineTo(segs[i * 4 + 2], segs[i * 4 + 3]);
      }
      ctx.lineWidth = 5 * dpr;
      ctx.strokeStyle = `rgba(${tokens.glowRgb}, ${(alpha * 0.07).toFixed(3)})`;
      ctx.stroke();
      ctx.lineWidth = 1.5 * dpr;
      ctx.strokeStyle = `rgba(${tokens.glowRgb}, ${(alpha * 0.55).toFixed(3)})`;
      ctx.stroke();
    }

    ctx.lineCap = 'butt';
  };

  const paintStill = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStraight();
  };

  const tick = (now) => {
    raf = 0;
    const seconds = now / 1000;
    while (ripples.length && seconds - ripples[0].t0 > RIPPLE_LIFE) ripples.shift();

    // A resting pointer still bends the grid, but nothing about that frame
    // changes. Keep the last rendered frame and stop; the next pointermove
    // restarts the loop. Otherwise a mouse parked on the page would burn a full
    // frame budget forever, on the tab that was supposed to be idle.
    if (ripples.length === 0) {
      if (!pointer.active) {
        // Nothing is holding the grid: settle back to the crisp static frame
        // rather than freezing the last stroked one.
        running = false;
        paintStill();
        return;
      }
      if ((now - lastDrawAt) > REST_AFTER_MS) {
        running = false;
        return;
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokeGrid(seconds);
    drawGlow();
    lastDrawAt = now;
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || !interactive()) return;
    if (document.hidden) return;
    running = true;
    raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    running = false;
  };

  const onMove = (event) => {
    if (!interactive()) return;
    if (railRight <= railLeft) updateLayoutBounds();
    if (
      railRight > railLeft &&
      event.clientX > railLeft + GRAVITY_RADIUS &&
      event.clientX < railRight - GRAVITY_RADIUS
    ) {
      const scrollY = window.scrollY;
      let insideOpaque = false;
      for (let b = 0; b < sectionBands.length; b += 1) {
        const top = sectionBands[b].topDoc - scrollY + GRAVITY_RADIUS;
        const bottom = sectionBands[b].bottomDoc - scrollY - GRAVITY_RADIUS;
        if (event.clientY > top && event.clientY < bottom) {
          insideOpaque = true;
          break;
        }
      }
      if (insideOpaque && ripples.length === 0) {
        if (pointer.active) onLeave();
        return;
      }
    }
    const now = performance.now();
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;

    const dx = event.clientX - spawn.x;
    const dy = event.clientY - spawn.y;
    if (dx * dx + dy * dy >= SPAWN_DIST * SPAWN_DIST && now - spawn.t >= SPAWN_MS) {
      ripples.push({ x: event.clientX, y: event.clientY, t0: now / 1000 });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
      spawn = { x: event.clientX, y: event.clientY, t: now };
    }

    // Keep the loop alive while the pointer moves; a parked pointer lets it
    // fall idle again (see REST_AFTER_MS).
    lastDrawAt = now;
    start();
  };

  const onLeave = () => {
    if (!pointer.active) return;
    pointer.active = false;
    lastDrawAt = performance.now();
    start();
  };

  // `pointerout` bubbles from every descendant, so a plain listener fires each
  // time the pointer crosses from one element to another and would extinguish
  // the well on every hover. Only an exit from the window counts: that is a
  // `pointerout` whose relatedTarget is null (moving onto an element always
  // carries the element it moved to). The pointer leaving the document is
  // reported as a `pointerleave` on <html>, which does not bubble.
  const onPointerOut = (event) => {
    if (event.relatedTarget) return;
    onLeave();
  };

  const onResize = () => {
    resize();
    if (!running) paintStill();
  };

  const onTheme = () => {
    tokens = readTokens();
    if (!running) paintStill();
  };

  const onTier = () => {
    if (interactive()) return;
    pointer.active = false;
    ripples.length = 0;
    stop();
    paintStill();
  };

  const onVisibility = () => {
    if (document.hidden) stop();
    else if (!running) paintStill();
  };

  // A static paint on every visit: the grid exists even without the animation.
  resize();
  paintStill();

  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointerout', onPointerOut, { passive: true });
  const onBlur = () => onLeave();
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  const themeObserver = new MutationObserver(onTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const railEl = document.querySelector('.rail');
  const railObserver =
    railEl && typeof ResizeObserver === 'function'
      ? new ResizeObserver(updateLayoutBounds)
      : null;
  railObserver?.observe(railEl);
  const offTier = onTierChange(onTier);

  return () => {
    stop();
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('pointerout', onPointerOut);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    themeObserver.disconnect();
    railObserver?.disconnect();
    offTier();
    canvas.remove();
  };
}
