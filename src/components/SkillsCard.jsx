import { skillGroups } from '../data/portfolio.js';

export default function SkillsCard() {
  return (
    <div className="rail-band c-skills">
      <div>
        <p className="eyebrow">Toolkit</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>What I reach for</h2>
      </div>
      <div className="skill-grid">
        {skillGroups.map((group) => (
          <div key={group.label}>
            <h3 className="skill-label">{group.label}</h3>
            <ul className="tags">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
