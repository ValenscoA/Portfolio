import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { projectCategories, projects } from '../data/portfolio.js';
import ProjectCard from './ProjectCard.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function WorkSection({ onOpenCase }) {
  const [category, setCategory] = useState('all');
  const { calm } = useMotionPrefs();

  const filtersRef = useRef(null);
  const btnRefs = useRef({});
  const categoryRef = useRef(category);
  const hasMeasuredRef = useRef(false);
  categoryRef.current = category;

  const [pill, setPill] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
    animate: false,
  });

  const measurePill = useCallback((shouldAnimate) => {
    const btn = btnRefs.current[categoryRef.current];
    if (!btn) return;
    const next = {
      x: btn.offsetLeft,
      y: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
    };
    setPill((cur) => {
      if (
        cur.ready &&
        cur.x === next.x &&
        cur.y === next.y &&
        cur.width === next.width &&
        cur.height === next.height
      ) {
        return cur;
      }
      return { ...next, ready: true, animate: shouldAnimate };
    });
  }, []);

  useLayoutEffect(() => {
    measurePill(hasMeasuredRef.current);
    hasMeasuredRef.current = true;
  }, [category, measurePill]);

  useEffect(() => {
    const container = filtersRef.current;
    if (!container) return undefined;

    let mounted = true;
    const resizeObserver =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => measurePill(false))
        : null;
    resizeObserver?.observe(container);

    document.fonts?.ready.then(() => {
      if (mounted) measurePill(false);
    });

    return () => {
      mounted = false;
      resizeObserver?.disconnect();
    };
  }, [measurePill]);

  const visibleProjects =
    category === 'all'
      ? projects
      : projects.filter((project) => project.category === category);

  const isSingle = visibleProjects.length === 1;

  return (
    <>
      <div className="section-head rail-band--head">
        <h2 className="section-title section-title--projects" id="work-heading">Projects</h2>
        <div
          className="work-filters"
          ref={filtersRef}
          role="group"
          aria-label="Filter projects by category"
        >
          {pill.ready && (
            <m.span
              className="work-filter-pill"
              aria-hidden="true"
              initial={false}
              animate={{ x: pill.x, y: pill.y, width: pill.width, height: pill.height }}
              transition={
                calm || !pill.animate
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 460, damping: 32, mass: 0.75 }
              }
            />
          )}
          {projectCategories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                ref={(el) => { btnRefs.current[cat.id] = el; }}
                type="button"
                className={`work-filter-btn${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
              >
                <span className="work-filter-label">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className={`work-grid${isSingle ? ' work-grid--single' : ''}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          {visibleProjects.map((project) => (
            <m.div
              key={project.id}
              id={`project-${project.id}`}
              className="work-slot"
              initial={calm ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={calm ? { opacity: 0 } : { opacity: 0, y: 4 }}
              transition={calm ? { duration: 0 } : { duration: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
            >
              <ProjectCard project={project} onOpenCase={onOpenCase} />
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
