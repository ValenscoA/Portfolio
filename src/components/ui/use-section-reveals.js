import { useEffect, useRef } from 'react';

export function useSectionReveals(home, calm) {
  const seen = useRef(new Set());

  useEffect(() => {
    if (!home || calm || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) => {
      let stagger = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        seen.current.add(target.id);
        if (target.classList.contains('work-slot')) {
          target.style.setProperty('--entry-delay', `${stagger * 60}ms`);
          stagger += 1;
        }
        target.classList.add('has-entered');
      }
    });
    for (const item of document.querySelectorAll('.rail-section:not(#about), .work-slot')) {
      if (!seen.current.has(item.id)) observer.observe(item);
    }
    return () => observer.disconnect();
  }, [home, calm]);
}
