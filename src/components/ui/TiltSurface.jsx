import { useEffect, useRef } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * Subtle 3D perspective tilt wrapper for inner media previews.
 * Active only on fine pointers and on the high quality tier.
 */
export default function TiltSurface({ children, className = '', maxTilt = 4 }) {
  const { tier, calm } = useMotionPrefs();
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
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
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const rotateY = (px * 2 * maxTilt).toFixed(2);
      const rotateX = (-py * 2 * maxTilt).toFixed(2);
      nextTransform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`;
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
  }, [calm, maxTilt, tier]);

  return (
    <div ref={ref} className={`ui-tilt ${className}`.trim()}>
      {children}
    </div>
  );
}
