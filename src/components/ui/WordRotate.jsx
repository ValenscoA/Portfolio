import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * Magic UI-style vertical word rotator for cycling through capabilities.
 */
export default function WordRotate({ words, intervalMs = 2800, className = '' }) {
  const { tier, calm } = useMotionPrefs();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (calm || words.length <= 1) return undefined;
    const id = setInterval(() => {
      setIndex((current) => (current + 1) % words.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [calm, intervalMs, words.length]);

  if (calm || words.length === 0) {
    return <span className={`ui-word-rotate ${className}`.trim()}>{words[0] ?? ''}</span>;
  }

  const useBlur = tier === 'high';

  return (
    <span className={`ui-word-rotate ${className}`.trim()}>
      <AnimatePresence mode="wait">
        <m.span
          key={words[index]}
          className="ui-word-rotate-item"
          initial={{ opacity: 0, y: 8, filter: useBlur ? 'blur(4px)' : 'none' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -8, filter: useBlur ? 'blur(4px)' : 'none' }}
          transition={{ duration: 0.26, ease: [0.22, 0.61, 0.36, 1] }}
        >
          {words[index]}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
