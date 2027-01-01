import { useEffect, useRef, useState } from 'react';
import { navItems, profile } from '../data/portfolio.js';
import { CopyIcon, MailIcon, SearchIcon } from './Icons.jsx';
import { Kbd, KbdGroup } from './ui/Kbd.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';
import '../styles/mobile-dock.css';

// Normalized 4x4 Bayer ordered-dithering threshold matrix
const BAYER4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

const CURSOR_RADIUS = 105;
const CURSOR_RADIUS_SQ = CURSOR_RADIUS * CURSOR_RADIUS;
const CURSOR_PUSH = 2200;
const CURSOR_RETURN = 34;
const CURSOR_DAMP = 6.2;
const MAX_STEP_S = 0.05;

function FooterHalftone({ theme }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const { calm, tier } = useMotionPrefs();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const offscreen = document.createElement('canvas');
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    const baseCanvas = document.createElement('canvas');
    const baseCtx = baseCanvas.getContext('2d');
    if (!offCtx || !baseCtx) return undefined;

    const pointer = { x: -9999, y: -9999, active: false };
    const prevDirty = { active: false, minX: 0, minY: 0, maxX: 0, maxY: 0 };
    let cachedWrapRect = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let cell = 5;
    let dotSize = 2.4;
    let rgb = '244, 244, 245';
    let isDark = theme !== 'light';

    // Flat typed-array particle buffers for visible dots only
    let count = 0;
    let hx = new Float32Array(0);
    let hy = new Float32Array(0);
    let px = new Float32Array(0);
    let py = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let isGlyph = new Uint8Array(0);
    let active = new Uint8Array(0);
    let activeList = new Int32Array(0);
    let activeCount = 0;

    let raf = 0;
    let lastTime = 0;
    const isMedium = tier === 'medium';
    const minFrameMs = isMedium ? 33 : 0;

    const readThemeInk = () => {
      isDark = theme !== 'light';
      const color = getComputedStyle(wrap).color;
      const channels = color.match(/\d+(\.\d+)?/g);
      if (channels && channels.length >= 3) {
        rgb = `${channels[0]}, ${channels[1]}, ${channels[2]}`;
      } else {
        rgb = isDark ? '26, 99, 255' : '0, 71, 235';
      }
    };

    const buildBase = () => {
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      if (!width || !height) return;

      dpr = isMedium ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = Math.max(1, Math.round(width * dpr));
      const ch = Math.max(1, Math.round(height * dpr));
      canvas.width = cw;
      canvas.height = ch;
      baseCanvas.width = cw;
      baseCanvas.height = ch;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cell = isMedium ? 6 : (width < 640 ? 4 : 5);
      dotSize = cell >= 6 ? 2.6 : cell >= 5 ? 2.4 : 2;
      const cols = Math.max(1, Math.ceil(width / cell));
      const rows = Math.max(1, Math.ceil(height / cell));

      offscreen.width = cols;
      offscreen.height = rows;
      offCtx.clearRect(0, 0, cols, rows);

      const fontSize = Math.max(14, Math.min(cols * 0.175, rows * 0.68));
      offCtx.fillStyle = '#FFFFFF';
      offCtx.font = `700 ${fontSize}px "Bricolage Grotesque", "Space Grotesk", system-ui, sans-serif`;
      offCtx.textAlign = 'center';
      offCtx.textBaseline = 'middle';
      offCtx.fillText('valvalrel', cols / 2, rows * 0.4);

      const pixels = offCtx.getImageData(0, 0, cols, rows).data;
      const totalCells = cols * rows;
      const glyphMask = new Uint8Array(totalCells);
      const haloMask = new Uint8Array(totalCells);

      for (let i = 0; i < totalCells; i += 1) {
        if (pixels[i * 4 + 3] > 76) glyphMask[i] = 1;
      }

      for (let cy = 0; cy < rows; cy += 1) {
        for (let cx = 0; cx < cols; cx += 1) {
          const idx = cy * cols + cx;
          if (glyphMask[idx]) continue;
          let near = false;
          for (let dy = -1; dy <= 1 && !near; dy += 1) {
            const ny = cy + dy;
            if (ny < 0 || ny >= rows) continue;
            for (let dx = -1; dx <= 1; dx += 1) {
              const nx = cx + dx;
              if (nx < 0 || nx >= cols) continue;
              if (glyphMask[ny * cols + nx]) {
                near = true;
                break;
              }
            }
          }
          if (near) haloMask[idx] = 1;
        }
      }

      const tempX = [];
      const tempY = [];
      const tempGlyph = [];

      for (let cy = 0; cy < rows; cy += 1) {
        const y = cy * cell;
        const t = Math.max(0, (cy / Math.max(1, rows - 1) - 0.08) / 0.92);
        const fieldDensity = (t ** 2.1) * 0.28;
        const bayerRow = BAYER4[cy & 3];

        for (let cx = 0; cx < cols; cx += 1) {
          const idx = cy * cols + cx;
          const bayer = bayerRow[cx & 3];
          if (glyphMask[idx]) {
            if (bayer < 0.82) {
              tempX.push(cx * cell);
              tempY.push(y);
              tempGlyph.push(1);
            }
          } else if (!haloMask[idx] && t > 0 && bayer < fieldDensity) {
            tempX.push(cx * cell);
            tempY.push(y);
            tempGlyph.push(0);
          }
        }
      }

      count = tempX.length;
      hx = Float32Array.from(tempX);
      hy = Float32Array.from(tempY);
      px = new Float32Array(count);
      py = new Float32Array(count);
      vx = new Float32Array(count);
      vy = new Float32Array(count);
      isGlyph = Uint8Array.from(tempGlyph);
      active = new Uint8Array(count);
      activeList = new Int32Array(count);
      activeCount = 0;
      prevDirty.active = false;

      baseCtx.clearRect(0, 0, width, height);

      const glyphAlpha = isDark ? 0.84 : 0.72;
      const fieldAlpha = isDark ? 0.56 : 0.40;

      baseCtx.fillStyle = `rgba(${rgb}, ${glyphAlpha})`;
      baseCtx.beginPath();
      for (let i = 0; i < count; i += 1) {
        if (isGlyph[i]) baseCtx.rect(hx[i], hy[i], dotSize, dotSize);
      }
      baseCtx.fill();

      baseCtx.fillStyle = `rgba(${rgb}, ${fieldAlpha})`;
      baseCtx.beginPath();
      for (let i = 0; i < count; i += 1) {
        if (!isGlyph[i]) baseCtx.rect(hx[i], hy[i], dotSize, dotSize);
      }
      baseCtx.fill();

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(baseCanvas, 0, 0, width, height);
    };

    const activateNearby = () => {
      if (!pointer.active) return;
      const minX = pointer.x - CURSOR_RADIUS;
      const maxX = pointer.x + CURSOR_RADIUS;
      const minY = pointer.y - CURSOR_RADIUS;
      const maxY = pointer.y + CURSOR_RADIUS;

      for (let i = 0; i < count; i += 1) {
        if (active[i]) continue;
        const x = hx[i];
        const y = hy[i];
        if (x < minX || x > maxX || y < minY || y > maxY) continue;
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        if (dx * dx + dy * dy < CURSOR_RADIUS_SQ) {
          active[i] = 1;
          activeList[activeCount] = i;
          activeCount += 1;
        }
      }
    };

    const paintFrame = () => {
      let curMinX = Infinity;
      let curMinY = Infinity;
      let curMaxX = -Infinity;
      let curMaxY = -Infinity;

      for (let k = 0; k < activeCount; k += 1) {
        const i = activeList[k];
        const x0 = hx[i];
        const y0 = hy[i];
        const x1 = x0 + px[i];
        const y1 = y0 + py[i];
        if (x0 < curMinX) curMinX = x0;
        if (x1 < curMinX) curMinX = x1;
        if (y0 < curMinY) curMinY = y0;
        if (y1 < curMinY) curMinY = y1;
        if (x0 + dotSize > curMaxX) curMaxX = x0 + dotSize;
        if (x1 + dotSize > curMaxX) curMaxX = x1 + dotSize;
        if (y0 + dotSize > curMaxY) curMaxY = y0 + dotSize;
        if (y1 + dotSize > curMaxY) curMaxY = y1 + dotSize;
      }

      let uMinX = curMinX;
      let uMinY = curMinY;
      let uMaxX = curMaxX;
      let uMaxY = curMaxY;

      if (prevDirty.active) {
        if (prevDirty.minX < uMinX) uMinX = prevDirty.minX;
        if (prevDirty.minY < uMinY) uMinY = prevDirty.minY;
        if (prevDirty.maxX > uMaxX) uMaxX = prevDirty.maxX;
        if (prevDirty.maxY > uMaxY) uMaxY = prevDirty.maxY;
      }

      if (uMaxX > uMinX && uMaxY > uMinY) {
        const pad = Math.ceil(dotSize) + 4;
        // Align to multiples of 2 CSS px so 1.5x DPR source coords stay integer pixels.
        const rx = Math.max(0, Math.floor((uMinX - pad) / 2) * 2);
        const ry = Math.max(0, Math.floor((uMinY - pad) / 2) * 2);
        const rx2 = Math.min(width, Math.ceil((uMaxX + pad) / 2) * 2);
        const ry2 = Math.min(height, Math.ceil((uMaxY + pad) / 2) * 2);
        const rw = rx2 - rx;
        const rh = ry2 - ry;

        if (rw > 0 && rh > 0) {
          const sx = Math.round(rx * dpr);
          const sy = Math.round(ry * dpr);
          const sw = Math.min(baseCanvas.width - sx, Math.round(rw * dpr));
          const sh = Math.min(baseCanvas.height - sy, Math.round(rh * dpr));

          ctx.clearRect(rx, ry, rw, rh);
          if (sw > 0 && sh > 0) {
            ctx.drawImage(baseCanvas, sx, sy, sw, sh, rx, ry, rw, rh);
          }
        }
      }

      if (activeCount > 0) {
        prevDirty.active = true;
        prevDirty.minX = curMinX;
        prevDirty.minY = curMinY;
        prevDirty.maxX = curMaxX;
        prevDirty.maxY = curMaxY;

        for (let k = 0; k < activeCount; k += 1) {
          const i = activeList[k];
          ctx.clearRect(hx[i] - 0.25, hy[i] - 0.25, dotSize + 0.5, dotSize + 0.5);
        }

        const glyphActiveAlpha = isDark ? 1 : 0.92;
        const fieldActiveAlpha = isDark ? 0.82 : 0.68;

        ctx.fillStyle = `rgba(${rgb}, ${glyphActiveAlpha})`;
        ctx.beginPath();
        for (let k = 0; k < activeCount; k += 1) {
          const i = activeList[k];
          if (isGlyph[i]) ctx.rect(hx[i] + px[i], hy[i] + py[i], dotSize, dotSize);
        }
        ctx.fill();

        ctx.fillStyle = `rgba(${rgb}, ${fieldActiveAlpha})`;
        ctx.beginPath();
        for (let k = 0; k < activeCount; k += 1) {
          const i = activeList[k];
          if (!isGlyph[i]) ctx.rect(hx[i] + px[i], hy[i] + py[i], dotSize, dotSize);
        }
        ctx.fill();
      } else {
        prevDirty.active = false;
      }
    };

    const tick = (now) => {
      raf = 0;
      if (minFrameMs && lastTime && now - lastTime < minFrameMs) {
        raf = requestAnimationFrame(tick);
        return;
      }

      const dt = lastTime ? Math.min(MAX_STEP_S, Math.max(0.001, (now - lastTime) / 1000)) : 0.016;
      lastTime = now;

      activateNearby();

      const decay = Math.exp(-CURSOR_DAMP * dt);
      let maxMotion = 0;
      let writeIndex = 0;

      for (let k = 0; k < activeCount; k += 1) {
        const i = activeList[k];

        if (pointer.active) {
          const dx = hx[i] + px[i] - pointer.x;
          const dy = hy[i] + py[i] - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < CURSOR_RADIUS_SQ) {
            const dist = Math.sqrt(distSq) || 0.001;
            const falloff = 1 - dist / CURSOR_RADIUS;
            const push = (CURSOR_PUSH * falloff * falloff * dt) / dist;
            vx[i] += dx * push;
            vy[i] += dy * push;
          }
        }

        vx[i] += -CURSOR_RETURN * px[i] * dt;
        vy[i] += -CURSOR_RETURN * py[i] * dt;
        vx[i] *= decay;
        vy[i] *= decay;

        const stepX = vx[i] * dt;
        const stepY = vy[i] * dt;
        px[i] += stepX;
        py[i] += stepY;

        const disp = Math.abs(px[i]) + Math.abs(py[i]);
        const speed = Math.abs(vx[i]) + Math.abs(vy[i]);

        if (!pointer.active && disp < 0.14 && speed < 0.45) {
          px[i] = 0;
          py[i] = 0;
          vx[i] = 0;
          vy[i] = 0;
          active[i] = 0;
          continue;
        }

        const frameDelta = Math.abs(stepX) + Math.abs(stepY) + speed * 0.02;
        if (frameDelta > maxMotion) maxMotion = frameDelta;

        activeList[writeIndex] = i;
        writeIndex += 1;
      }

      activeCount = writeIndex;
      paintFrame();

      if (activeCount > 0 && (!pointer.active || maxMotion > 0.035)) {
        raf = requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    const wake = () => {
      if (!raf) {
        lastTime = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const finePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const invalidateRect = () => {
      cachedWrapRect = null;
    };

    const onPointerEnter = () => {
      cachedWrapRect = wrap.getBoundingClientRect();
    };

    const onPointerMove = (event) => {
      if (calm || tier === 'low' || !finePointer || event.pointerType !== 'mouse') return;
      const rect = cachedWrapRect || (cachedWrapRect = wrap.getBoundingClientRect());
      if (!rect.width || !rect.height) return;
      const scale = width / rect.width;
      pointer.x = (event.clientX - rect.left) * scale;
      pointer.y = (event.clientY - rect.top) * scale;
      pointer.active = true;
      wake();
    };

    const onPointerLeave = () => {
      cachedWrapRect = null;
      if (!pointer.active) return;
      pointer.active = false;
      if (activeCount > 0) wake();
    };

    const refresh = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      lastTime = 0;
      cachedWrapRect = null;
      readThemeInk();
      buildBase();
    };

    refresh();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(refresh) : null;
    resizeObserver?.observe(wrap);

    let mounted = true;
    document.fonts?.ready.then(() => {
      if (mounted) refresh();
    });

    wrap.addEventListener('pointerenter', onPointerEnter, { passive: true });
    wrap.addEventListener('pointermove', onPointerMove, { passive: true });
    wrap.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', invalidateRect, { passive: true });

    return () => {
      mounted = false;
      if (raf) cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      wrap.removeEventListener('pointerenter', onPointerEnter);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', invalidateRect);
    };
  }, [calm, theme, tier]);

  return (
    <div className="footer-halftone" ref={wrapRef} role="presentation">
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

export function FloatingDock({ onOpenCommandPalette, onCopyEmail, copied, hidden = false }) {
  const [retreat, setRetreat] = useState('');

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 640px)');
    let anchor;
    let collapsed = false;

    const onScroll = () => {
      // Ignore rubber-band overscroll and require deliberate travel before changing direction.
      const bottom = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, bottom));
      const next = y > 16 && (collapsed ? y > anchor - 8 : y >= anchor + 8);
      if (next === collapsed) {
        anchor = collapsed ? Math.max(anchor, y) : Math.min(anchor, y);
        return;
      }
      anchor = y;
      collapsed = next;
      setRetreat(next ? (mobile.matches ? 'is-hidden' : 'is-retreated') : '');
    };

    const sync = () => {
      anchor = window.scrollY;
      collapsed = false;
      setRetreat('');
    };

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    mobile.addEventListener('change', sync);
    return () => {
      mobile.removeEventListener('change', sync);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const isHidden = hidden || retreat === 'is-hidden';
  const hiddenTabIndex = isHidden ? -1 : undefined;

  return (
    <div
      id="command-dock"
      className={`footer-dock ${retreat}${hidden ? ' is-obscured' : ''}`}
      aria-hidden={isHidden || undefined}
    >
      <button
        type="button"
        className="footer-dock-search"
        onClick={onOpenCommandPalette}
        aria-label="Open command palette"
        aria-haspopup="dialog"
        tabIndex={hiddenTabIndex}
      >
        <SearchIcon />
        <span className="footer-dock-text">
          what&rsquo;s next?
          <span className="footer-dock-caret" aria-hidden="true" />
        </span>
      </button>
      <div className="footer-dock-actions">
        <button
          type="button"
          className="footer-dock-icon"
          onClick={onCopyEmail}
          aria-label={copied ? 'Email address copied' : `Copy email address ${profile.email}`}
          tabIndex={hiddenTabIndex}
        >
          {copied ? <CopyIcon copied={copied} /> : <MailIcon />}
        </button>
        <button
          type="button"
          className="footer-dock-kbd-btn"
          onClick={onOpenCommandPalette}
          aria-label="Open command palette"
          tabIndex={hiddenTabIndex}
        >
          <KbdGroup>
            <Kbd size="sm" listenKey={['Meta', 'Control']} aria-label="Command">&#8984;</Kbd>
            <Kbd size="sm" listenKey="k">K</Kbd>
          </KbdGroup>
        </button>
      </div>
    </div>
  );
}

export default function Footer({
  theme,
  onOpenCommandPalette,
  onSelectBoard,
  onOpenResume,
}) {
  const jump = (id) => (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onSelectBoard?.(id);
  };

  const openResume = (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onOpenResume?.();
  };

  return (
    <footer className="site-footer">
      <div className="footer-meta">
        <div className="footer-row">
          <div className="footer-brand">
            <a className="footer-sig" href="#top" aria-label="Back to top">
              <span>valvalrel</span>
              <svg className="footer-sig-line" viewBox="0 0 88 10" fill="none" aria-hidden="true">
                <path
                  d="M2 7.5C26 2.5 58 2 86 5.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
            </a>
            <span className="footer-copy">&copy; 2027 {profile.name}</span>
          </div>
          <button
            type="button"
            className="footer-shortcut"
            onClick={onOpenCommandPalette}
            aria-label="Open command dock"
          >
            <span>Press</span>
            <KbdGroup>
              <Kbd size="sm" listenKey={['Meta', 'Control']} aria-label="Command">&#8984;</Kbd>
              <Kbd size="sm" listenKey="k">K</Kbd>
            </KbdGroup>
            <span>to open the dock</span>
          </button>
        </div>

        <div className="footer-row footer-row--links">
          <nav className="footer-nav" aria-label="Footer sections">
            {navItems.map((item) => (
              <a
                key={item.id}
                className="footer-link"
                href={`#${item.id}`}
                onClick={jump(item.id)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="footer-externals">
            <a
              className="footer-link"
              href={profile.github}
              target="_blank"
              rel="noreferrer noopener"
            >
              GitHub
            </a>
            <a
              className="footer-link"
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer noopener"
            >
              LinkedIn
            </a>
            <a
              className="footer-link"
              href={profile.x}
              target="_blank"
              rel="noreferrer noopener"
            >
              X
            </a>
            <a
              className="footer-link"
              href={profile.resume}
              onClick={openResume}
            >
              Resume
            </a>
            <a className="footer-link" href="#top">
              Top &uarr;
            </a>
          </div>
        </div>
      </div>

      <div className="footer-stage">
        <FooterHalftone theme={theme} />
      </div>
    </footer>
  );
}
