import { useEffect, useRef, useState } from 'react';
import { currentTier } from '../quality.js';

// Glyphs are picked for silhouette, not meaning: katakana, digits and a few
// ASCII symbols. Latin runs are deliberately thin — a column that happens to
// spell a word reads as a bug rather than as rain.
const GLYPHS = Array.from(
  'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン' +
    'ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポ' +
    '0123456789' +
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ' +
    '<>/\\|[]{}=+*#$%&@',
);

// A 4x5 pixel font, just wide enough for the wordmark. Four columns is the
// narrowest width where M and N stay apart; the art is filled cell by cell
// rather than drawn as glyphs, so adjacent pixels merge into strokes instead
// of reading as a dotted outline.
const FONT = {
  V: ['#  #', '#  #', '#  #', '#  #', ' ## '],
  A: [' ## ', '#  #', '####', '#  #', '#  #'],
  L: ['#   ', '#   ', '#   ', '#   ', '####'],
  E: ['####', '#   ', '### ', '#   ', '####'],
  N: ['#  #', '## #', '# ##', '#  #', '#  #'],
  S: ['####', '#   ', '####', '   #', '####'],
  C: ['####', '#   ', '#   ', '#   ', '####'],
  O: [' ## ', '#  #', '#  #', '#  #', ' ## '],
  '.': ['    ', '    ', '    ', '    ', ' #  '],
  M: ['#  #', '####', '####', '#  #', '#  #'],
};

const WORDMARK = 'VALENSCO.ME';

const ART = Array.from({ length: 5 }, (_, row) =>
  WORDMARK.split('').map((letter) => FONT[letter][row]).join(' '),
);
const ART_WIDTH = ART[0].length;
const ART_HEIGHT = ART.length;

// The rain runs alone for a moment, then the wordmark is written in a diagonal
// wave, then it holds long enough to be read. All of it is timed from mount so
// the reveal never jumps if `load` fires late; only the exit waits for the page.
// Kept deliberately tight: the animation is a flourish, not a reason to make
// someone wait for the page they came for.
const WRITE_START_MS = 150;
const WRITE_MS = 450;
const HOLD_MS = 300;
const FLASH_MS = 130;
const FLOOR_MS = WRITE_START_MS + WRITE_MS + HOLD_MS;
const CEILING_MS = 2200;
const EXIT_MS = 400;
const CALM_FLOOR_MS = 350;

// The wave is mostly horizontal, with a little row offset so columns do not
// switch on in perfectly straight lines.
const TARGETS = [];
for (let row = 0; row < ART_HEIGHT; row += 1) {
  for (let col = 0; col < ART_WIDTH; col += 1) {
    if (ART[row][col] === '#') {
      const wave = (col / (ART_WIDTH - 1)) * 0.82 + (row / (ART_HEIGHT - 1)) * 0.18;
      TARGETS.push({ col, row, delay: WRITE_START_MS + wave * WRITE_MS });
    }
  }
}

// Frame and resolution budgets follow the same tier the rest of the page uses.
// The loader is opaque black with no backdrop blur, so it is far cheaper per
// frame than the pane glass, but it still repaints a full-screen canvas.
const TIERS = {
  high: { fps: 30, dpr: 2, cell: 18, speed: [10, 24] },
  medium: { fps: 20, dpr: 1.25, cell: 20, speed: [8, 18] },
  low: { fps: 10, dpr: 1, cell: 24, speed: [6, 14] },
};

const SESSION_KEY = 'va-loaded';

const shouldSkipLoader = () => {
  try {
    if (new URLSearchParams(window.location.search).get('loader') === '1') return false;
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

export default function Loader({ onReveal }) {
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState(() => (shouldSkipLoader() ? 'done' : 'loading'));
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;

  // Dismissal is time-boxed in both directions: at least FLOOR_MS of rain and
  // writing, at most CEILING_MS of it, then the overlay fades on a fixed exit.
  useEffect(() => {
    if (phase === 'done') {
      onRevealRef.current?.();
      return undefined;
    }

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const floor = calm ? CALM_FLOOR_MS : FLOOR_MS;
    const started = performance.now();
    const timers = new Set();
    let exiting = false;

    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };

    const exit = () => {
      if (exiting) return;
      exiting = true;
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        /* storage may be unavailable */
      }
      setPhase('exiting');
      onRevealRef.current?.();
      // The exit is a fade, not motion, so it can be near-instant for anyone
      // who asked the system to reduce motion.
      if (calm) setPhase('done');
      else later(() => setPhase('done'), EXIT_MS);
    };

    const reveal = () => {
      later(exit, Math.max(0, floor - (performance.now() - started)));
    };

    if (document.readyState === 'complete') reveal();
    else window.addEventListener('load', reveal, { once: true });

    later(exit, CEILING_MS);

    return () => {
      window.removeEventListener('load', reveal);
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    };
  }, []);

  // No scrolling behind a full-screen overlay. Restored when the loader leaves,
  // and also if the app ever unmounts mid-load.
  useEffect(() => {
    if (phase === 'done') return undefined;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [phase]);

  const active = phase !== 'done';

  useEffect(() => {
    if (!active) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const config = TIERS[currentTier()] ?? TIERS.high;
    const font = `${Math.round(config.cell * 0.82)}px "JetBrains Mono", "Cascadia Mono", Consolas, "Courier New", monospace`;
    const frameMs = 1000 / config.fps;
    const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
    const startedAt = performance.now();

    let width = 0;
    let height = 0;
    let rows = 0;
    let columns = [];
    let cell = 0;
    let artFont = '';
    let originX = 0;
    let originY = 0;
    let bg = '#060607';
    let raf = 0;
    let last = 0;
    let running = true;

    // The trail is made by painting the background over the whole canvas at low
    // alpha each frame: every glyph dims through a handful of grays instead of
    // being cleared at once. It is also why the canvas must sit on an opaque
    // background — the overlay supplies it, and the canvas reads the same value.
    //
    // The streaks are seeded too. The loader only lives for a couple of
    // seconds, so a field that is still filling in when it starts fading reads
    // as a stutter rather than as rain. Heads stay around 0.6 so the written
    // wordmark, at full white, is unmistakably the brightest thing on screen.
    const TAIL = [0.6, 0.42, 0.3, 0.21, 0.15, 0.1, 0.07, 0.05, 0.035, 0.025];

    const seed = () => {
      for (let index = 0; index < columns.length; index += 1) {
        const column = columns[index];
        if (column.y < 0) continue;
        const head = Math.floor(column.y);
        for (let step = 0; step < TAIL.length; step += 1) {
          const row = head - step;
          if (row < 0 || row >= rows) continue;
          ctx.fillStyle = `rgba(255, 255, 255, ${TAIL[step]})`;
          ctx.fillText(step === 0 ? column.glyph : pick(), index * config.cell, row * config.cell);
        }
      }
    };

    const layout = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      // Fit the art to the viewport: 90% of the width at most, and never taller
      // than 30% of the height, with a floor so a narrow phone still gets a
      // readable pixel size rather than a hairline.
      cell = Math.max(4, Math.min(18, Math.floor((width * 0.9) / ART_WIDTH)));
      cell = Math.min(cell, Math.floor((height * 0.3) / ART_HEIGHT));
      artFont = `${Math.max(8, Math.round(cell * 0.95))}px "JetBrains Mono", "Cascadia Mono", Consolas, "Courier New", monospace`;
      originX = Math.round((width - ART_WIDTH * cell) / 2);
      originY = Math.round((height - ART_HEIGHT * cell) / 2);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, config.dpr);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      rows = Math.ceil(height / config.cell) + 2;
      columns = Array.from({ length: Math.ceil(width / config.cell) }, () => {
        // Most columns start on screen: the rain should already be falling on
        // frame one. The rest are staggered above the top edge so the field
        // keeps receiving new columns instead of resetting in unison.
        const onScreen = Math.random() < 0.78;
        return {
          y: onScreen ? Math.random() * rows : -Math.random() * rows * 0.7,
          row: Number.NEGATIVE_INFINITY,
          glyph: pick(),
          speed: config.speed[0] + Math.random() * (config.speed[1] - config.speed[0]),
        };
      });

      layout();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
      seed();
    };

    // Cells that have settled are filled solid. Cells that have just arrived
    // flash as a random rain glyph for a moment first, so the wordmark reads as
    // something the rain condenses into rather than a layer that switches on
    // underneath it. Two passes keep the colour changes to two per frame
    // instead of one per cell.
    const paintArt = (elapsed) => {
      if (elapsed < WRITE_START_MS) return;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      for (let index = 0; index < TARGETS.length; index += 1) {
        const target = TARGETS[index];
        if (elapsed - target.delay < FLASH_MS) continue;
        ctx.fillRect(
          originX + target.col * cell,
          originY + target.row * cell,
          cell,
          cell,
        );
      }

      // Below roughly ten pixels a glyph no longer fits its cell, so small
      // screens get a plain white flash instead.
      if (cell >= 10) {
        ctx.font = artFont;
        ctx.textAlign = 'center';
        for (let index = 0; index < TARGETS.length; index += 1) {
          const target = TARGETS[index];
          const age = elapsed - target.delay;
          if (age < 0 || age >= FLASH_MS) continue;
          ctx.fillText(
            pick(),
            originX + target.col * cell + cell / 2,
            originY + target.row * cell,
          );
        }
        ctx.textAlign = 'left';
        ctx.font = font;
      } else {
        ctx.fillStyle = '#FFFFFF';
        for (let index = 0; index < TARGETS.length; index += 1) {
          const target = TARGETS[index];
          const age = elapsed - target.delay;
          if (age < 0 || age >= FLASH_MS) continue;
          ctx.fillRect(
            originX + target.col * cell,
            originY + target.row * cell,
            cell,
            cell,
          );
        }
      }
    };

    const paint = (elapsed, dt) => {
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      for (let index = 0; index < columns.length; index += 1) {
        const column = columns[index];
        column.y += column.speed * dt;
        const row = Math.floor(column.y);

        // One glyph per cell at most: repainting the same cell every frame
        // would stack alpha and turn the head into a static white blob.
        if (row === column.row) continue;
        column.row = row;
        column.glyph = pick();

        if (row < 0) continue;
        if (row > rows) {
          column.y = -Math.random() * rows * 0.6 - 1;
          column.row = Number.NEGATIVE_INFINITY;
          continue;
        }
        ctx.fillText(column.glyph, index * config.cell, row * config.cell);
      }

      paintArt(elapsed);
    };

    const tick = (now) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      if (now - last < frameMs) return;
      // Clamped so a backgrounded tab does not teleport every column on the
      // first frame back.
      const dt = Math.min(0.12, Math.max(0.001, (now - last) / 1000));
      last = now;
      paint(now - startedAt, dt);
    };

    const onResize = () => {
      resize();
      if (calm) paint(FLOOR_MS, 0);
    };

    bg = getComputedStyle(canvas).getPropertyValue('--loader-bg').trim() || bg;
    resize();

    if (calm) {
      // A still frame with the wordmark already written: the preference asks
      // for less motion, not for a blank screen.
      paint(FLOOR_MS, 0);
    } else {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', onResize);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [active]);

  if (phase === 'done') return null;

  return (
    <div
      className={`loader is-${phase}`}
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
    >
      <canvas className="loader-rain" ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
