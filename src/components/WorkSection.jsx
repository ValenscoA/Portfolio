import { projects } from '../data/portfolio.js';
import ProjectCard from './ProjectCard.jsx';

export default function WorkSection({ onOpenCase }) {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="eyebrow">Work</p>
          <h2 className="section-title">Selected projects</h2>
        </div>
      </div>
      <div className="work-grid">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} onOpenCase={onOpenCase} />
        ))}
      </div>
    </>
  );
}
