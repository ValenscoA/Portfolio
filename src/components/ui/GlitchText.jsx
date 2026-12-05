import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_-#%+*<>[]';
const BURST_DURATION_MS = 460;
const FLICKER_INTERVAL_MS = 52;
const FLICKER_STEPS = 7;

function flickerText(source) {
  const chars = source.split('');
  const eligible = [];
  for (let i = 0; i < chars.length; i += 1) {
    if (!/\s/.test(chars[i]) && chars[i] !== '·') {
      eligible.push(i);
    }
  }
  if (eligible.length === 0) return source;

  const count = Math.min(eligible.length, 2 + ((Math.random() * 2) | 0));
  for (let n = 0; n < count; n += 1) {
    const pickAt = n + ((Math.random() * (eligible.length - n)) | 0);
    const idx = eligible[pickAt];
    eligible[pickAt] = eligible[n];
    eligible[n] = idx;
    chars[idx] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
  }
  return chars.join('');
}

/**
 * Monochrome cyber-glitch hover/focus text effect.
 * Pure CSS slice by default; set `scramble` for monospace labels where
 * glyph replacement cannot cause proportional-font line jitter.
 */
export default function GlitchText({ text, className = '', scramble = false }) {
  const safeText = text == null ? '' : String(text);
  const { calm } = useMotionPrefs();
  const [display, setDisplay] = useState(safeText);
  const [glitching, setGlitching] = useState(false);
  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    setGlitching(false);
    setDisplay(safeText);
  }, [clearTimers, safeText]);

  const trigger = useCallback(() => {
    if (calm || !safeText) return;
    clearTimers();

    setGlitching(true);

    if (scramble) {
      setDisplay(flickerText(safeText));

      let step = 1;
      intervalRef.current = setInterval(() => {
        step += 1;
        if (step >= FLICKER_STEPS) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          setDisplay(safeText);
          return;
        }
        setDisplay(flickerText(safeText));
      }, FLICKER_INTERVAL_MS);
    }

    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setGlitching(false);
      setDisplay(safeText);
    }, BURST_DURATION_MS);
  }, [calm, clearTimers, safeText, scramble]);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (calm) {
      stop();
    } else {
      setDisplay(safeText);
    }
  }, [calm, safeText, stop]);

  if (calm) {
    return <span className={className}>{safeText}</span>;
  }

  return (
    <span
      className={`ui-glitch ${glitching ? 'is-glitching' : ''} ${className}`.trim()}
      data-text={safeText}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' || !event.pointerType) {
          trigger();
        }
      }}
      onFocus={trigger}
    >
      {scramble && glitching ? <span className="sr-only">{safeText}</span> : null}
      <span className="ui-glitch-main" aria-hidden={scramble && glitching ? 'true' : undefined}>
        {scramble ? display : safeText}
      </span>
    </span>
  );
}
