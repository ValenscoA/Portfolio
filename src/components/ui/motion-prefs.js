import { useEffect, useState } from 'react';
import { currentTier, onTierChange } from '../../quality.js';

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(REDUCE_QUERY).matches;
}

/**
 * Tracks the active rendering tier and reduced-motion preference so UI effects
 * step down or turn off alongside the rest of the page's quality budget.
 */
export function useMotionPrefs() {
  const [tier, setTier] = useState(() => currentTier());
  const [reduced, setReduced] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const offTier = onTierChange((nextTier) => setTier(nextTier));
    const media = window.matchMedia(REDUCE_QUERY);
    const onChange = () => setReduced(media.matches);
    media.addEventListener('change', onChange);
    return () => {
      offTier();
      media.removeEventListener('change', onChange);
    };
  }, []);

  return {
    tier,
    reduced,
    calm: reduced || tier === 'low',
  };
}
