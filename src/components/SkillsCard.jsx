import { skillGroups } from '../data/portfolio.js';
import TechIcon from './TechIcons.jsx';

export default function SkillsCard() {
  return (
    <div className="rail-band c-skills">
      <h2 className="card-title" id="skills-heading">What I reach for</h2>
      <div className="skill-grid">
        {skillGroups.map((group) => (
          <div key={group.label}>
            <h3 className="skill-label">{group.label}</h3>
            <ul className="tags">
              {group.items.map((item) => (
                <li key={item}>
                  <TechIcon name={item} size={13} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
