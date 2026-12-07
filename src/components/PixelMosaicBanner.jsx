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

export default function PixelMosaicBanner({ theme }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const { calm, tier } = useMotionPrefs();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const canvasStop = readCanvasStop(theme);
    const stops = [canvasStop, ...(theme === 'light' ? LIGHT_RAMP : DARK_RAMP)];
    const finePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const gap = 2;
    let width = 0;
    let height = 0;
    let stepX = 13;
    let stepY = 13;
    let cols = 0;
    let rows = 0;
    let cachedRect = null;
    let raf = 0;
    const hovered = { c: -1, r: -1 };

    const draw = () => {
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      if (!width || !height) return;

      const dpr = tier === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(width * dpr));
      const ch = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetStep = width < 520 ? 11 : 13;
      cols = Math.max(1, Math.round((width - gap) / targetStep));
      stepX = (width - gap) / cols;
      const tileW = Math.max(1, stepX - gap);
      stepY = Math.max(4, Math.round(stepX));
      const tileH = Math.max(1, stepY - gap);
      rows = Math.max(1, Math.ceil((height - gap) / stepY));

      ctx.fillStyle = `rgb(${canvasStop[1]}, ${canvasStop[2]}, ${canvasStop[3]})`;
      ctx.fillRect(0, 0, width, height);

      const activeRows = Math.max(1, rows - 2);

      for (let r = 0; r < rows - 2; r += 1) {
        const t = activeRows > 1 ? r / (activeRows - 1) : 0;
        const density = Math.pow(Math.max(0, 1 - t), 1.65);

        for (let c = 0; c < cols; c += 1) {
          let level = 0;
          if (!(t > 0.18 && hashCell(c, r) > density * 1.15)) {
            level = Math.max(
              0.24,
              Math.min(
                1,
                Math.pow(Math.max(0, 1 - t * 0.78), 1.25) +
                  (hashCell(c + 137, r + 53) - 0.5) * 0.34,
              ),
            );
          }

          if (hovered.c >= 0 && hovered.r >= 0) {
            const dist = Math.abs(c - hovered.c) + Math.abs(r - hovered.r);
            if (dist === 0) level = Math.max(0.72, Math.min(1, level + 0.35));
            else if (dist === 1) level = level > 0 ? Math.min(1, level + 0.16) : 0.36;
          }

          if (level > 0) {
            ctx.fillStyle = sampleRamp(stops, level);
            ctx.fillRect(gap + c * stepX, gap + r * stepY, tileW, tileH);
          }
        }
      }
    };

    const scheduleDraw = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
    };

    const canHover = finePointer && !calm && tier !== 'low';

    const onPointerEnter = () => {
      if (!canHover) return;
      cachedRect = wrap.getBoundingClientRect();
    };

    const onPointerMove = (event) => {
      if (!canHover || event.pointerType !== 'mouse') return;
      const rect = cachedRect || (cachedRect = wrap.getBoundingClientRect());
      if (!rect.width || !rect.height) return;
      const rawC = Math.floor(((event.clientX - rect.left) * (width / rect.width) - gap * 0.5) / stepX);
      const rawR = Math.floor(((event.clientY - rect.top) * (height / rect.height) - gap * 0.5) / stepY);
      const inActive = rawC >= 0 && rawC < cols && rawR >= 0 && rawR < rows - 2;
      const nextC = inActive ? rawC : -1;
      const nextR = inActive ? rawR : -1;
      if (nextC === hovered.c && nextR === hovered.r) return;
      hovered.c = nextC;
      hovered.r = nextR;
      scheduleDraw();
    };

    const onPointerLeave = () => {
      cachedRect = null;
      if (hovered.c === -1 && hovered.r === -1) return;
      hovered.c = -1;
      hovered.r = -1;
      scheduleDraw();
    };

    const invalidateRect = () => {
      cachedRect = null;
    };

    draw();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : null;
    resizeObserver?.observe(wrap);

    wrap.addEventListener('pointerenter', onPointerEnter, { passive: true });
    wrap.addEventListener('pointermove', onPointerMove, { passive: true });
    wrap.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', invalidateRect, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      wrap.removeEventListener('pointerenter', onPointerEnter);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', invalidateRect);
    };
  }, [calm, theme, tier]);

  return (
    <div className="hero-mosaic" ref={wrapRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
