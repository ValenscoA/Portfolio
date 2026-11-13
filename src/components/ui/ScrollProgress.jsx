import { useEffect, useRef } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * Magic UI-style top reading/scroll progress indicator pinned under the header.
 */
export default function ScrollProgress() {
  const { calm } = useMotionPrefs();
  const barRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || calm) return undefined;

    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / max));
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [calm]);

  if (calm) return null;

  return <span ref={barRef} className="scroll-progress" aria-hidden="true" />;
}
