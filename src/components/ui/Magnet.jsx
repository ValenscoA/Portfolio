import { useEffect, useRef } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * React Bits-style magnetic pull wrapper for primary controls.
 * Uses compositor-only translate3d on an outer wrapper so the button's own
 * :hover and :active transforms stay untouched.
 */
export default function Magnet({ children, strength = 0.14, maxOffset = 5, className = '' }) {
  const { calm } = useMotionPrefs();
  const wrapRef = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const reset = () => {
      el.style.transform = '';
    };

    if (calm || (typeof window.matchMedia === 'function' && !window.matchMedia('(hover: hover) and (pointer: fine)').matches)) {
      reset();
      return undefined;
    }

    const onMove = (event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = (event.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (event.clientY - (rect.top + rect.height / 2)) * strength;
      const x = Math.max(-maxOffset, Math.min(maxOffset, dx));
      const y = Math.max(-maxOffset, Math.min(maxOffset, dy));
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', reset, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', reset);
      reset();
    };
  }, [calm, maxOffset, strength]);

  return (
    <span ref={wrapRef} className={`ui-magnet ${className}`.trim()}>
      {children}
    </span>
  );
}
