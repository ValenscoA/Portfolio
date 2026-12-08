import { currentTier } from './quality.js';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const RIP_MS = 1200;
const SEAM_MS = 1170;
const PRELOAD_TIMEOUT_MS = 1800;

let active = false;

function hashCell(c, r) {
  let h = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const nextFrame = () =>
  new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Builds synchronized equal-vertex stair-stepped polygon keyframes:
 * - revealFrames: opens /resume from the vertical center (50%) to 0%..100%
 * - leftSeamFrames / rightSeamFrames: thin jagged cobalt pixel bands riding
 *   along both tearing edges of the live Home page.
 */
function buildRipPolygons(bands = 30, steps = 28) {
  const revealFrames = [];
  const leftSeamFrames = [];
  const rightSeamFrames = [];

  for (let s = 0; s <= steps; s += 1) {
    const p = s / steps;

    const revRight = [];
    const revLeft = [];
    const leftInner = [];
    const leftOuter = [];
    const rightOuter = [];
    const rightInner = [];

    for (let b = 0; b < bands; b += 1) {
      const y0 = ((b / bands) * 100).toFixed(2);
      const y1 = (((b + 1) / bands) * 100).toFixed(2);

      const fromCenter = bands > 1 ? Math.abs((b + 0.5) / bands - 0.5) * 2 : 0;
      const lag = fromCenter * 0.42;
      const localP = Math.max(0, Math.min(1, (p - lag) / (1 - 0.42)));
      const localEased =
        localP < 0.5 ? 4 * localP * localP * localP : 1 - (-2 * localP + 2) ** 3 / 2;

      let inL;
      let inR;
      let outL;
      let outR;

      if (s === 0 || localP <= 0) {
        inL = 50;
        inR = 50;
        outL = 50;
        outR = 50;
      } else if (s === steps || localP >= 1) {
        inL = 0;
        inR = 100;
        outL = 0;
        outR = 100;
      } else {
        const jitterL = (hashCell(3, b) - 0.5) * 0.24 * (1 - localP);
        const jitterR = (hashCell(11, b) - 0.5) * 0.24 * (1 - localP);

        const reachL = Math.max(0, Math.min(1, localEased * 1.12 + jitterL));
        const reachR = Math.max(0, Math.min(1, localEased * 1.12 + jitterR));

        const rimFade = Math.sin(localP * Math.PI);
        const rimL = (2.6 + hashCell(23, b) * 2.6) * rimFade;
        const rimR = (2.6 + hashCell(37, b) * 2.6) * rimFade;

        inL = 50 * (1 - reachL);
        inR = 50 + 50 * reachR;
        outL = Math.max(0, inL - rimL);
        outR = Math.min(100, inR + rimR);
      }

      const inLStr = `${inL.toFixed(2)}%`;
      const inRStr = `${inR.toFixed(2)}%`;
      const outLStr = `${outL.toFixed(2)}%`;
      const outRStr = `${outR.toFixed(2)}%`;

      revRight.push(`${inRStr} ${y0}%`, `${inRStr} ${y1}%`);
      revLeft.unshift(`${inLStr} ${y1}%`, `${inLStr} ${y0}%`);

      leftInner.push(`${inLStr} ${y0}%`, `${inLStr} ${y1}%`);
      leftOuter.unshift(`${outLStr} ${y1}%`, `${outLStr} ${y0}%`);

      rightOuter.push(`${outRStr} ${y0}%`, `${outRStr} ${y1}%`);
      rightInner.unshift(`${inRStr} ${y1}%`, `${inRStr} ${y0}%`);
    }

    revealFrames.push(`polygon(${revRight.concat(revLeft).join(', ')})`);
    leftSeamFrames.push(`polygon(${leftInner.concat(leftOuter).join(', ')})`);
    rightSeamFrames.push(`polygon(${rightOuter.concat(rightInner).join(', ')})`);
  }

  return { revealFrames, leftSeamFrames, rightSeamFrames };
}

async function runCanvasRipFallback(onSwap) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-rip-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  try {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onSwap?.();
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const style = getComputedStyle(document.documentElement);
    const canvasColor = style.getPropertyValue('--canvas').trim() || '#080808';
    const cobalt = style.getPropertyValue('--cobalt').trim() || '#1A63FF';
    const heat2 = style.getPropertyValue('--heat-2').trim() || '#0031A8';
    const heat3 = style.getPropertyValue('--heat-3').trim() || '#004BE0';
    const heat4 = style.getPropertyValue('--heat-4').trim() || '#2E7BFF';

    ctx.fillStyle = canvasColor;
    ctx.fillRect(0, 0, width, height);
    onSwap?.();
    await nextFrame();
    await nextFrame();

    const tileSize = width < 520 ? 18 : 24;
    const cols = Math.max(1, Math.ceil(width / tileSize));
    const rows = Math.max(1, Math.ceil(height / tileSize));
    const tearAt = new Float32Array(cols * rows);

    for (let r = 0; r < rows; r += 1) {
      const fromCenter = rows > 1 ? Math.abs((r + 0.5) / rows - 0.5) * 2 : 0;
      const rowZig = (hashCell(17, r) - 0.5) * 0.12;
      for (let c = 0; c < cols; c += 1) {
        const nx = cols > 1 ? Math.abs((c + 0.5) / cols - 0.5) * 2 : 0;
        const scatter = (hashCell(c, r) - 0.5) * 0.18;
        const rawTear = nx * 0.58 + fromCenter * 0.3 + rowZig + scatter;
        tearAt[r * cols + c] = Math.max(0.02, Math.min(0.98, rawTear));
      }
    }

    const ripStart = performance.now();
    while (true) {
      const now = await nextFrame();
      const p = Math.min(1, (now - ripStart) / RIP_MS);
      const eased = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      const front = eased * 1.18;

      ctx.clearRect(0, 0, width, height);
      for (let r = 0; r < rows; r += 1) {
        const y = r * tileSize;
        for (let c = 0; c < cols; c += 1) {
          const delta = tearAt[r * cols + c] - front;
          if (delta <= 0) continue;

          const x = c * tileSize;
          if (delta < 0.045) {
            const flake = tileSize * 0.62;
            const pad = (tileSize - flake) * 0.5;
            ctx.fillStyle = hashCell(c + 5, r + 19) > 0.45 ? heat4 : cobalt;
            ctx.fillRect(x + pad, y + pad, flake, flake);
          } else if (delta < 0.14) {
            const tone = hashCell(c + 9, r + 11);
            ctx.fillStyle = tone > 0.66 ? cobalt : tone > 0.33 ? heat3 : heat2;
            ctx.fillRect(x, y, tileSize + 0.5, tileSize + 0.5);
          } else {
            ctx.fillStyle = canvasColor;
            ctx.fillRect(x, y, tileSize + 0.5, tileSize + 0.5);
          }
        }
      }

      if (p >= 1) break;
    }
  } finally {
    canvas.remove();
  }
}

/**
 * Rips the live Home page open from the vertical center seam outward with
 * cobalt pixelated tear edges, revealing the already-loaded /resume underneath.
 */
export async function runPixelRipTransition({ onSwap, preload } = {}) {
  if (active) return;
  active = true;

  try {
    const preloadPromise = preload
      ? Promise.resolve(preload()).catch(() => {})
      : Promise.resolve();
    await Promise.race([preloadPromise, sleep(PRELOAD_TIMEOUT_MS)]);

    const calm =
      typeof window === 'undefined' ||
      typeof document === 'undefined' ||
      window.matchMedia?.(REDUCED_MOTION)?.matches ||
      currentTier() === 'low';

    if (calm) {
      onSwap?.();
      return;
    }

    if (typeof document.startViewTransition === 'function') {
      const root = document.documentElement;
      const seamLeft = document.createElement('div');
      seamLeft.className = 'rip-seam-layer rip-seam-layer--left';
      seamLeft.setAttribute('aria-hidden', 'true');

      const seamRight = document.createElement('div');
      seamRight.className = 'rip-seam-layer rip-seam-layer--right';
      seamRight.setAttribute('aria-hidden', 'true');

      root.classList.add('is-theme-switching');

      let transition;
      try {
        transition = document.startViewTransition(() => {
          onSwap?.();
          document.body.append(seamLeft, seamRight);
        });
      } catch {
        seamLeft.remove();
        seamRight.remove();
        root.classList.remove('is-theme-switching');
        onSwap?.();
        return;
      }

      const { revealFrames, leftSeamFrames, rightSeamFrames } = buildRipPolygons();

      transition.ready
        .then(() => {
          const revealAnim = root.animate(
            { clipPath: revealFrames },
            {
              duration: RIP_MS,
              easing: 'linear',
              fill: 'forwards',
              pseudoElement: '::view-transition-new(root)',
            },
          );
          const leftAnim = root.animate(
            { clipPath: leftSeamFrames },
            {
              duration: SEAM_MS,
              easing: 'linear',
              fill: 'forwards',
              pseudoElement: '::view-transition-new(rip-seam-left)',
            },
          );
          const rightAnim = root.animate(
            { clipPath: rightSeamFrames },
            {
              duration: SEAM_MS,
              easing: 'linear',
              fill: 'forwards',
              pseudoElement: '::view-transition-new(rip-seam-right)',
            },
          );

          Promise.all([leftAnim.finished, rightAnim.finished])
            .then(() => {
              seamLeft.remove();
              seamRight.remove();
            })
            .catch(() => {});

          return revealAnim.finished.catch(() => {});
        })
        .catch(() => {});

      await transition.finished.finally(() => {
        seamLeft.remove();
        seamRight.remove();
        root.classList.remove('is-theme-switching');
      });
      return;
    }

    await runCanvasRipFallback(onSwap);
  } finally {
    active = false;
  }
}
