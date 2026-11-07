import { useEffect, useRef } from 'react';
import { currentTier, onTierChange } from '../quality.js';

const DENSITY = 7000;
const MIN_DOTS = 90;
const MAX_DOTS = 260;

// The dots drift and twinkle slowly, so they gain nothing from a 60Hz repaint.
// They matter far more for what they cost: this canvas sits behind the panes,
// and every time it paints, the backdrop-filter on each pane has to be
// recomposited. Measured on this page, painting the field at full frame rate
// held the whole document at ~16fps; capping the field itself frees the rest of
// the page (cursor, hover transitions) to run at display rate. 20 is the low
// end that still reads as continuous travel rather than a slideshow: a dot
// covers under 2.5px between paints, less than its own radius.
const FRAME_MS = 1000 / 20;

// Drift is expressed in CSS pixels per second, never per frame. Per-frame
// numbers silently change the motion whenever FRAME_MS is retuned, which is how
// this field ended up crawling ~2px a second and reading as a still image.
// 14-40px/s crosses a laptop viewport in roughly 25-90 seconds: unmistakably
// moving while you watch it, still just texture behind the glass if you don't.
const DRIFT_MIN = 14;
const DRIFT_MAX = 40;
// A dot that drifts on one straight line for a minute looks like it is on a
// rail, so each one also sways a few pixels on its own slow sine.
const SWAY_MIN = 3;
const SWAY_MAX = 11;
// Cap on the integrated step. A tab that was backgrounded for a minute would
// otherwise teleport the whole field on the first frame back.
const MAX_STEP_S = 0.1;

// The cursor is a soft repulsion field, not a gravity well. Dots inside
// CURSOR_RADIUS are pushed outward and then spring back to their drift path.
// It stays local on purpose: the previous hook nudged the whole field by 8px,
// which reads as the page sliding rather than as the cursor touching anything.
// A dot passing close to the cursor peaks around 40-50px of displacement and is
// home in about 0.4s, so a sweep looks like a hand through the field.
//
// CURSOR_RETURN is a spring, and it is not decoration. Damping the push
// velocity alone integrates to a *finite* offset that never decays: measured at
// 84px of permanent dent per dot, which scatters the whole field after a few
// sweeps. The spring is what makes the displacement return to zero.
const CURSOR_RADIUS = 150;
const CURSOR_PUSH = 2400;
const CURSOR_RETURN = 30;
const CURSOR_DAMP = 5.5;

// Alpha is quantised into a handful of bands so the whole field can be filled in
// a few calls. Every dot used to set its own `fillStyle` string and issue its own
// `fill()` — 260 style parses and 260 rasterised fills per paint, on the thread
// that also has to answer the pointer. Bands cost a slightly coarser twinkle,
// invisible at these alphas, and cut the paint to one fill per band.
const BANDS = 6;

const TIERS = {
  high: { fps: 20, dpr: 2, spacing: DENSITY },
  // Fewer dots, softer resolution and a slower field: at 12fps a dot moves under
  // 3.5px per paint, which still reads as drift rather than as steps.
  medium: { fps: 12, dpr: 1.25, spacing: DENSITY * 1.7 },
  // No field at all. The canvas is hidden by CSS as well, so this is belt and
  // braces: nothing schedules a frame.
  low: { fps: 0, dpr: 1, spacing: DENSITY },
};

const configFor = (tier) => TIERS[tier] ?? TIERS.high;

export default function Particles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: -9999, y: -9999, active: false };
    let config = configFor(currentTier());
    let dots = [];
    let width = 0;
    let height = 0;
    let rgb = '255, 255, 255';
    let strength = 1;
    let bands = [];
    let raf = 0;
    let lastPaint = 0;
    let frameMs = 1000 / config.fps;

    const readPalette = () => {
      const style = getComputedStyle(canvas);
      const channels = style.color.match(/\d+(\.\d+)?/g);
      if (channels && channels.length >= 3) {
        rgb = `${channels[0]}, ${channels[1]}, ${channels[2]}`;
        const luma = Number(channels[0]) * 0.299 + Number(channels[1]) * 0.587 + Number(channels[2]) * 0.114;
        strength = luma > 128 ? 1 : 1.45;
      }
      // One string per band, built once per theme instead of once per dot per
      // frame. The band's alpha is its upper edge; the eye cannot tell 0.42 from
      // 0.36 on a two-pixel dot under a blurred pane.
      bands = Array.from({ length: BANDS }, (_, index) => {
        const alpha = Math.min(0.85, ((index + 1) / BANDS) * 0.85 * strength);
        return `rgba(${rgb}, ${alpha.toFixed(3)})`;
      });
    };

    const build = () => {
      const count = Math.round(
        Math.min(MAX_DOTS, Math.max(MIN_DOTS, (width * height) / config.spacing)),
      );
      dots = Array.from({ length: count }, () => {
        const big = Math.random() < 0.14;
        const depth = 0.5 + Math.random() * 0.9;
        const speed = DRIFT_MIN + Math.random() * (DRIFT_MAX - DRIFT_MIN);
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          // Nearer dots (higher depth) travel faster. That speed spread is what
          // separates the field into layers once it actually moves; a single
          // shared velocity reads as one flat sheet sliding past.
          vx: (Math.random() - 0.5) * speed * 0.4,
          vy: -speed * (0.55 + depth * 0.45),
          // Displacement from the cursor push, integrated separately from the
          // drift so the field can never accumulate a permanent dent: this
          // decays to zero on its own and the dot returns to its drift path.
          px: 0,
          py: 0,
          pvx: 0,
          pvy: 0,
          r: big ? 1.8 + Math.random() * 1.5 : 0.6 + Math.random() * 1.2,
          alpha: (big ? 0.1 : 0.2) + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
          twinkle: 0.35 + Math.random() * 0.8,
          sway: SWAY_MIN + Math.random() * (SWAY_MAX - SWAY_MIN),
          swayPhase: Math.random() * Math.PI * 2,
          swayRate: 0.4 + Math.random() * 0.5,
          depth,
        };
      });
    };

    // Reused between paints so a 20fps loop does not allocate three arrays per
    // frame and hand the collector 60 arrays a second.
    const bandPaths = Array.from({ length: BANDS }, () => []);

    const paint = (time) => {
      ctx.clearRect(0, 0, width, height);
      const seconds = time / 1000;

      for (const path of bandPaths) path.length = 0;

      for (const dot of dots) {
        const pulse = 0.72 + Math.sin(time * 0.0006 * dot.twinkle + dot.phase) * 0.28;
        const alpha = Math.min(0.85, dot.alpha * pulse * strength);
        const band = Math.min(BANDS - 1, Math.floor((alpha / 0.85) * BANDS));
        const sway = Math.sin(seconds * dot.swayRate + dot.swayPhase) * dot.sway;
        bandPaths[band].push(dot.x + dot.px + sway, dot.y + dot.py, dot.r);
      }

      for (let index = 0; index < BANDS; index += 1) {
        const path = bandPaths[index];
        if (!path.length) continue;
        ctx.beginPath();
        for (let at = 0; at < path.length; at += 3) {
          ctx.moveTo(path[at] + path[at + 2], path[at + 1]);
          ctx.arc(path[at], path[at + 1], path[at + 2], 0, Math.PI * 2);
        }
        ctx.fillStyle = bands[index];
        ctx.fill();
      }
    };

    const tick = (time) => {
      raf = requestAnimationFrame(tick);
      // rAF still runs every frame, but the field only steps and repaints once
      // per frameMs. Returning early keeps the scheduling on rAF (so the browser
      // can still pause it when hidden) while skipping the paint that would force
      // every pane's backdrop to recomposite.
      if (time - lastPaint < frameMs) return;
      const dt = Math.min(MAX_STEP_S, Math.max(0, (time - lastPaint) / 1000));
      lastPaint = time;

      const decay = Math.exp(-CURSOR_DAMP * dt);

      for (const dot of dots) {
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;

        // Push only when the pointer is actually over the page. With the
        // pointer parked outside the window, dx/dy fall outside the radius and
        // the branch costs nothing, so dots simply keep drifting.
        if (pointer.active) {
          const dx = dot.x + dot.px - pointer.x;
          const dy = dot.y + dot.py - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < CURSOR_RADIUS * CURSOR_RADIUS) {
            const dist = Math.sqrt(distSq) || 0.001;
            // Squared falloff, so the centre of the field pushes hard and the
            // rim fades out instead of ending on a visible circular seam.
            const falloff = 1 - dist / CURSOR_RADIUS;
            const push = (CURSOR_PUSH * falloff * falloff * dt) / dist;
            dot.pvx += dx * push;
            dot.pvy += dy * push;
          }
        }

        // Damped spring back to the drift path. The decay is applied per
        // second, so the settle time is identical at any frame rate.
        dot.pvx += -CURSOR_RETURN * dot.px * dt;
        dot.pvy += -CURSOR_RETURN * dot.py * dt;
        dot.pvx *= decay;
        dot.pvy *= decay;
        dot.px += dot.pvx * dt;
        dot.py += dot.pvy * dt;

        if (dot.y < -12) {
          dot.y = height + 12;
          dot.x = Math.random() * width;
        }
        if (dot.x < -12) dot.x = width + 12;
        else if (dot.x > width + 12) dot.x = -12;
      }
      paint(time);
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const start = () => {
      stop();
      readPalette();
      if (!config.fps || motionQuery.matches || document.hidden) {
        paint(performance.now());
        return;
      }
      frameMs = 1000 / config.fps;
      lastPaint = 0;
      raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      const dpr = Math.min(config.dpr, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (!config.fps || motionQuery.matches || document.hidden) {
        paint(performance.now());
      } else {
        cancelAnimationFrame(raf);
        frameMs = 1000 / config.fps;
        lastPaint = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    // The canvas is `pointer-events: none` and fixed at the viewport origin,
    // so client coordinates are already the field's coordinates.
    const onPointerMove = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const themeObserver = new MutationObserver(() => {
      readPalette();
      if (motionQuery.matches) paint(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const onVisibility = () => (document.hidden ? stop() : start());
    const onMotionChange = () => start();

    // A demotion while the page is open retunes the field in place: fewer dots,
    // lower resolution, slower clock, or nothing at all at the bottom tier.
    const offTier = onTierChange((tier) => {
      const next = configFor(tier);
      if (next.fps === config.fps && next.dpr === config.dpr && next.spacing === config.spacing) return;
      config = next;
      resize();
      start();
    });

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotionChange);

    resize();

    return () => {
      stop();
      offTier();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotionChange);
      themeObserver.disconnect();
    };
  }, []);

  return <canvas className="particles" ref={canvasRef} aria-hidden="true" />;
}
