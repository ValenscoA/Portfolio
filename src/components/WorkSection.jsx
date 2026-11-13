import { useState } from 'react';
import { m } from 'motion/react';
import { projectCategories, projects } from '../data/portfolio.js';
import ProjectCard from './ProjectCard.jsx';
import GlitchText from './ui/GlitchText.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function WorkSection({ onOpenCase }) {
  const [category, setCategory] = useState('all');
  const { calm } = useMotionPrefs();

  const visibleProjects =
    category === 'all'
      ? projects
      : projects.filter((project) => project.category === category);

  return (
    <>
      <div className="section-head">
        <div>
          <p className="eyebrow">Work</p>
          <h2 className="section-title"><GlitchText text="Selected systems" /></h2>
        </div>
        <div className="work-filters" role="group" aria-label="Filter projects by category">
          {projectCategories.map((cat) => {
            const active = category === cat.id;
            const count =
              cat.id === 'all'
                ? projects.length
                : projects.filter((project) => project.category === cat.id).length;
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
                <span className="work-filter-label">
                  {cat.label}
                  <span className="work-filter-count">{count}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="work-grid">
        {visibleProjects.map((project, index) => (
          <ProjectCard
            key={project.id}
            project={project}
            revealDelay={(index % 2) * 70}
            onOpenCase={onOpenCase}
          />
        ))}
      </div>
    </>
  );
}
