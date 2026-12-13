import { useEffect, useRef } from 'react';
import { useMotionPrefs } from './ui/motion-prefs.js';

const DARK_RAMP = [
  [0.22, 2, 14, 58],
  [0.5, 0, 36, 148],
  [0.78, 0, 68, 232],
  [1.0, 18, 108, 255],
];

const LIGHT_RAMP = [
  [0.25, 216, 230, 255],
  [0.55, 122, 168, 255],
  [0.82, 26, 99, 255],
  [1.0, 0, 71, 235],
];

function parseColorRgb(raw, fallback) {
  const value = raw.trim();
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return [
      parseInt(value.slice(1, 3), 16),
      parseInt(value.slice(3, 5), 16),
      parseInt(value.slice(5, 7), 16),
    ];
  }
  const match = value.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return fallback;
}

function readCanvasStop(theme) {
  const fallback = theme === 'light' ? [250, 247, 240] : [8, 8, 8];
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--canvas');
  return [0.0, ...parseColorRgb(raw, fallback)];
}

function hashCell(c, r) {
  let h = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function sampleRamp(stops, value) {
  const v = Math.max(0, Math.min(1, value));
  for (let i = 0; i < stops.length - 1; i += 1) {
    const a = stops[i];
    const b = stops[i + 1];
    if (v <= b[0] || i === stops.length - 2) {
      const span = Math.max(1e-5, b[0] - a[0]);
      const f = Math.max(0, Math.min(1, (v - a[0]) / span));
      const r = Math.round(a[1] + (b[1] - a[1]) * f);
      const g = Math.round(a[2] + (b[2] - a[2]) * f);
      const bl = Math.round(a[3] + (b[3] - a[3]) * f);
      return `rgb(${r}, ${g}, ${bl})`;
    }
  }
  const last = stops[stops.length - 1];
  return `rgb(${last[1]}, ${last[2]}, ${last[3]})`;
}

// Only rebuild the occupied cells and their base colors when the layout changes.
function createMosaic(width, height, stops) {
  const gap = 2;
  const targetStep = width < 520 ? 11 : 13;
  const cols = Math.max(1, Math.round((width - gap) / targetStep));
  const stepX = (width - gap) / cols;
  const stepY = Math.max(4, Math.round(stepX));
  const tileW = Math.max(1, stepX - gap);
  const tileH = stepY - gap;
  const rows = Math.ceil((height - gap) / stepY) - 2;
  const cells = [];

  for (let r = 0; r < rows; r += 1) {
    const t = rows > 1 ? r / (rows - 1) : 0;
    const density = (1 - t) ** 1.65;
    const base = (1 - t * 0.78) ** 1.25;
    for (let c = 0; c < cols; c += 1) {
      if (t > 0.18 && hashCell(c, r) > density * 1.15) continue;
      const level = Math.max(0.24, base + (hashCell(c + 137, r + 53) - 0.5) * 0.34);
      cells.push({
        x: gap + c * stepX + tileW / 2,
        y: gap + r * stepY + tileH / 2,
        color: sampleRamp(stops, level),
        dissolveAt: hashCell(c + 71, r + 29) * 2.5,
        dx: 0,
        dy: 0,
      });
    }
  }
  return { cells, tileW, tileH, stepY };
}

export default function PixelMosaicBanner({ theme }) {
  const canvasRef = useRef(null);
  const { calm, tier } = useMotionPrefs();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const canvasStop = readCanvasStop(theme);
    const stops = [canvasStop, ...(theme === 'light' ? LIGHT_RAMP : DARK_RAMP)];
    const background = sampleRamp(stops, 0);
    const highlight = theme === 'light' ? '#4bb4ff' : '#72caff';
    const animate = !calm && typeof IntersectionObserver === 'function';
    const medium = tier === 'medium';
    const reach = medium ? 38 : 52;
    const push = medium ? 3 : 4.5;
    const rippleDuration = medium ? 560 : 720;
    const glintDuration = 1850;

    let width = 0;
    let height = 0;
    let mosaic;
    let visible = !document.hidden;
    let intersecting = true;
    let raf = 0;
    let lastFrame = 0;
    let glintTimer = 0;
    let glintStart = 0;
    let rippleStart = 0;
    let rippleX = 0;
    let rippleY = 0;
    let hovering = false;
    let pointerX = 0;
    let pointerYAtTop = 0;

    function scheduleDraw() {
      if (visible && !raf) raf = requestAnimationFrame(draw);
    }

    function scheduleGlint() {
      glintTimer = window.setTimeout(() => {
        glintStart = performance.now();
        scheduleDraw();
      }, (medium ? 9500 : 5500) + Math.random() * 4500);
    }

    function draw(now) {
      raf = 0;
      if (!mosaic) return;
      const { cells, tileW, tileH, stepY } = mosaic;
      const elapsed = lastFrame ? Math.min(now - lastFrame, 50) : 16;
      const ease = 1 - Math.exp(-elapsed / 65);
      const scroll = animate ? window.scrollY : 0;
      const pointerY = pointerYAtTop + scroll;
      const dissolve = Math.min(1, Math.max(0, scroll / height));
      const ripple = rippleStart ? Math.max(0, now - rippleStart) / rippleDuration : 0;
      const radius = ripple * Math.min(width * 0.7, medium ? 210 : 300);
      if (ripple >= 1) rippleStart = 0;

      const glint = glintStart ? (now - glintStart) / glintDuration : 0;
      if (glintStart && glint >= 1) {
        glintStart = 0;
        scheduleGlint();
      }
      const glintX = glint * (width + 80) - 40;
      const glintY = glintStart ? stepY * (1.5 + Math.sin(glint * Math.PI * 2)) : 0;

      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
      let settling = false;
      for (const cell of cells) {
        let glow = 0;
        if (hovering || cell.dx || cell.dy) {
          let dx = 0;
          let dy = 0;
          if (hovering) {
            const x = cell.x - pointerX;
            const y = cell.y - pointerY;
            const distance = Math.sqrt(x * x + y * y);
            if (distance < reach) {
              const force = push * (1 - distance / reach) ** 2 / Math.max(6, distance);
              dx = x * force;
              dy = y * force;
            }
          }
          if (Math.abs(dx - cell.dx) + Math.abs(dy - cell.dy) > 0.03) {
            cell.dx += (dx - cell.dx) * ease;
            cell.dy += (dy - cell.dy) * ease;
            settling = true;
          } else {
            cell.dx = dx;
            cell.dy = dy;
          }
          glow = (Math.abs(cell.dx) + Math.abs(cell.dy)) * 0.08;
        }

        if (rippleStart) {
          const x = cell.x - rippleX;
          const y = cell.y - rippleY;
          const distance = Math.abs(Math.sqrt(x * x + y * y) - radius);
          glow = Math.max(glow, (1 - distance / 24) * (1 - ripple) * 0.85);
        }
        if (glintStart) {
          const falloff = Math.abs(cell.x - glintX) / 34 + Math.abs(cell.y - glintY) / 20;
          glow = Math.max(glow, (1 - falloff) * 0.75);
        }

        const alpha = 1 - Math.min(1, Math.max(0, dissolve - cell.dissolveAt) * 2);
        if (!alpha) continue;
        const left = cell.x - tileW / 2 + cell.dx;
        const top = cell.y - tileH / 2 + cell.dy;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = cell.color;
        ctx.fillRect(left, top, tileW, tileH);
        if (glow > 0) {
          ctx.globalAlpha = glow * alpha;
          ctx.fillStyle = highlight;
          ctx.fillRect(left, top, tileW, tileH);
        }
      }
      ctx.globalAlpha = 1;

      // A stationary pointer holds its shape without keeping a frame loop alive.
      if (settling || rippleStart || glintStart) {
        lastFrame = now;
        scheduleDraw();
      } else {
        lastFrame = 0;
      }
    }

    function resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, tier === 'low' ? 1 : medium ? 1.5 : 2);
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (!w || !h || (width === w && height === h && canvas.width === cw && canvas.height === ch)) return;
      width = w;
      height = h;
      canvas.width = cw;
      canvas.height = ch;
      ctx.setTransform(cw / w, 0, 0, ch / h, 0, 0);
      mosaic = createMosaic(w, h, stops);
      if (visible || !animate) {
        cancelAnimationFrame(raf);
        draw(performance.now());
      }
    }

    function onPointerMove(event) {
      if (event.pointerType !== 'mouse') return;
      hovering = true;
      pointerX = event.offsetX;
      pointerYAtTop = event.offsetY - window.scrollY;
      scheduleDraw();
    }

    function onPointerLeave() {
      if (!hovering) return;
      hovering = false;
      scheduleDraw();
    }

    function onClick(event) {
      rippleX = event.offsetX;
      rippleY = event.offsetY;
      rippleStart = performance.now();
      scheduleDraw();
    }

    function stop() {
      cancelAnimationFrame(raf);
      window.clearTimeout(glintTimer);
      raf = lastFrame = glintStart = rippleStart = 0;
      hovering = false;
    }

    function updateVisibility() {
      const next = intersecting && !document.hidden;
      if (visible === next) return;
      visible = next;
      if (!visible) {
        stop();
        return;
      }
      scheduleDraw();
      scheduleGlint();
    }

    resize();
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', resize);
    function stopResize() {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
    }
    if (!animate) return stopResize;

    const visibilityObserver = new IntersectionObserver((entries) => {
      intersecting = entries[entries.length - 1].isIntersecting;
      updateVisibility();
    });
    visibilityObserver.observe(canvas);
    document.addEventListener('visibilitychange', updateVisibility);
    if (visible) scheduleGlint();
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointercancel', onPointerLeave);
    canvas.addEventListener('click', onClick);
    window.addEventListener('scroll', scheduleDraw, { passive: true });

    return () => {
      stop();
      stopResize();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointercancel', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('scroll', scheduleDraw);
    };
  }, [calm, theme, tier]);

  return (
    <div className="hero-mosaic" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
