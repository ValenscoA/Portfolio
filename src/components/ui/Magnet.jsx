import { useEffect, useRef } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * React Bits-style magnetic pull wrapper for primary controls.
 * Active only on fine pointers and on the high quality tier.
 */
export default function Magnet({ children, strength = 0.14, maxOffset = 5, className = '' }) {
  const { tier, calm } = useMotionPrefs();
  const wrapRef = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const reset = () => {
      el.style.transform = '';
    };

    const finePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (calm || tier !== 'high' || !finePointer) {
      reset();
      return undefined;
    }

    let raf = 0;
    let nextTransform = '';
    let cachedRect = null;

    const invalidate = () => {
      cachedRect = null;
    };

    const paint = () => {
      raf = 0;
      el.style.transform = nextTransform;
    };

    const onEnter = () => {
      cachedRect = el.getBoundingClientRect();
    };

    const onMove = (event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = cachedRect || (cachedRect = el.getBoundingClientRect());
      if (!rect.width || !rect.height) return;
      const dx = (event.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (event.clientY - (rect.top + rect.height / 2)) * strength;
      const x = Math.max(-maxOffset, Math.min(maxOffset, dx));
      const y = Math.max(-maxOffset, Math.min(maxOffset, dy));
      nextTransform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      cachedRect = null;
      reset();
    };

    el.addEventListener('pointerenter', onEnter, { passive: true });
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('scroll', invalidate, { passive: true });
    window.addEventListener('resize', invalidate);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', invalidate);
      window.removeEventListener('resize', invalidate);
      reset();
    };
  }, [calm, maxOffset, strength, tier]);

  return (
    <span ref={wrapRef} className={`ui-magnet ${className}`.trim()}>
      {children}
    </span>
  );
}
