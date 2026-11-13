import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

// Monospace ASCII glyphs keep the exact character advance width so scrambling
// never shifts adjacent layout.
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-+/*#%';

/**
 * React Bits-style monospace glyph scramble on hover/focus (or initial reveal).
 */
export default function DecryptedText({ text, className = '', triggerOnMount = false, active = true }) {
  const { calm } = useMotionPrefs();
  const [display, setDisplay] = useState(text);
  const [scrambling, setScrambling] = useState(false);
  const timerRef = useRef(null);
  const didMountRef = useRef(false);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setScrambling(false);
    setDisplay(text);
  }, [text]);

  const run = useCallback(() => {
    if (calm) return;
    if (timerRef.current) clearInterval(timerRef.current);

    let step = 0;
    const totalSteps = text.length * 2;
    setScrambling(true);

    timerRef.current = setInterval(() => {
      step += 1;
      const revealed = Math.floor(step / 2);
      const next = text
        .split('')
        .map((char, index) => {
          if (char === ' ' || char === '·') return char;
          if (index < revealed) return char;
          return GLYPHS[(Math.random() * GLYPHS.length) | 0];
        })
        .join('');

      setDisplay(next);

      if (step >= totalSteps) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setScrambling(false);
        setDisplay(text);
      }
    }, 26);
  }, [calm, text]);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    if (calm) stop();
  }, [calm, stop]);

  useEffect(() => {
    if (!triggerOnMount || !active || calm || didMountRef.current) return;
    didMountRef.current = true;
    run();
  }, [active, calm, run, triggerOnMount]);

  if (calm) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span
      className={`ui-decrypt ${className}`.trim()}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') run();
      }}
      onFocus={run}
    >
      {scrambling ? (
        <>
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">{display}</span>
        </>
      ) : (
        text
      )}
    </span>
  );
}
