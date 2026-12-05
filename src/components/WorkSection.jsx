import { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { projectCategories, projects } from '../data/portfolio.js';
import ProjectCard from './ProjectCard.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function WorkSection({ onOpenCase }) {
  const [category, setCategory] = useState('all');
  const { calm } = useMotionPrefs();

  const visibleProjects =
    category === 'all'
      ? projects
      : projects.filter((project) => project.category === category);

  const isSingle = visibleProjects.length === 1;

  return (
    <>
      <div className="section-head rail-band--head">
        <div>
          <p className="eyebrow">Work</p>
          <h2 className="section-title">Selected systems</h2>
        </div>
        <div className="work-filters" role="group" aria-label="Filter projects by category">
          {projectCategories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`work-filter-btn${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
              >
                {active && (
                  <m.span
                    className="work-filter-pill"
                    layoutId="work-filter-pill"
                    transition={
                      calm
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }
                    }
                    aria-hidden="true"
                  />
                )}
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
