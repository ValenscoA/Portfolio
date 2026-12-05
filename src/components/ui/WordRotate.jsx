import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * Magic UI-style vertical word rotator for cycling through capabilities.
 * Pauses automatically when hidden or scrolled off-screen.
 */
export default function WordRotate({ words, intervalMs = 2800, className = '' }) {
  const { calm } = useMotionPrefs();
  const [index, setIndex] = useState(0);
  const hostRef = useRef(null);

  useEffect(() => {
    if (calm || words.length <= 1) return undefined;

    let timer = 0;
    let inView = true;

    const sync = () => {
      const shouldRun = inView && !document.hidden;
      if (shouldRun && !timer) {
        timer = setInterval(() => {
          setIndex((current) => (current + 1) % words.length);
        }, intervalMs);
      } else if (!shouldRun && timer) {
        clearInterval(timer);
        timer = 0;
      }
    };

    const observer =
      typeof IntersectionObserver === 'function' && hostRef.current
        ? new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting ?? true;
              sync();
            },
            { threshold: 0.05 },
          )
        : null;

    if (observer && hostRef.current) observer.observe(hostRef.current);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      if (timer) clearInterval(timer);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [calm, intervalMs, words.length]);

  if (calm || words.length === 0) {
    return (
      <span ref={hostRef} className={`ui-word-rotate ${className}`.trim()}>
        {words[0] ?? ''}
      </span>
    );
  }

  return (
    <span ref={hostRef} className={`ui-word-rotate ${className}`.trim()}>
      <AnimatePresence mode="wait">
        <m.span
          key={words[index]}
          className="ui-word-rotate-item"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
        >
          {words[index]}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
