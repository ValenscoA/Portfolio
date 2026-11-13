import { useEffect, useRef, useState } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * Magic UI-style scroll reveal hook for bento grid cards.
 * Uses CSS `translate` + `opacity` rather than `transform`, so `.card:hover`
 * keeps its own lift without fighting an inline transform, and avoids wrapping
 * grid children in extra DOM nodes.
 */
export function useBlurFade({ immediate = false, delay = 0 } = {}) {
  const { calm } = useMotionPrefs();
  const ref = useRef(null);
  const [state, setState] = useState(() => (immediate || calm ? 'done' : 'pending'));

  useEffect(() => {
    if (calm || immediate) {
      setState('done');
      return undefined;
    }

    const el = ref.current;
    if (!el || state === 'done') return undefined;

    if (typeof IntersectionObserver !== 'function') {
      setState('done');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState('visible');
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [calm, immediate, state]);

  const className =
    state === 'done'
      ? ''
      : state === 'visible'
        ? 'ui-blur-fade is-visible'
        : 'ui-blur-fade';

  const style = state === 'done' || !delay ? undefined : { '--reveal-delay': `${delay}ms` };

  const onAnimationEnd = (event) => {
    if (event.target === ref.current && event.animationName === 'ui-blur-fade-in') {
      setState('done');
    }
  };

  return { ref, className, style, onAnimationEnd };
}
