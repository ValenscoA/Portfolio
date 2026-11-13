import { useMemo, useState } from 'react';
import { projects, skillGroups } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';
import { useBlurFade } from './ui/useBlurFade.js';

const SKILL_ALIASES = {
  React: ['React', 'React 19'],
  'Vue 3': ['Vue 3'],
  'Node.js': ['Node.js'],
  JavaScript: ['JavaScript'],
  Swift: ['Swift'],
  SwiftUI: ['SwiftUI'],
  Rust: ['Rust'],
  Tauri: ['Tauri 2'],
  SQLite: ['SQLite'],
  Express: ['Express 5'],
  Docker: ['Docker'],
};

export default function SkillsCard() {
  const reveal = useBlurFade({ delay: 70 });
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [hoveredSkill, setHoveredSkill] = useState(null);

  const activeSkill = hoveredSkill ?? selectedSkill;

  const usageMap = useMemo(() => {
    const map = new Map();
    for (const group of skillGroups) {
      for (const item of group.items) {
        const names = SKILL_ALIASES[item] ?? [item];
        const matched = projects
          .filter((project) => project.stack.some((tech) => names.includes(tech)))
          .map((project) => project.title);
        map.set(item, matched.length ? matched.join(', ') : `${group.label} stack`);
      }
    }
    return map;
  }, []);

  return (
    <article
      className={`card c-skills ${reveal.className}`.trim()}
      ref={reveal.ref}
      style={reveal.style}
      onAnimationEnd={reveal.onAnimationEnd}
    >
      <CardLight />
      <div className="skills-head">
        <div>
          <p className="eyebrow">Toolkit</p>
          <h2 className="card-title" style={{ marginTop: 6 }}>What I reach for</h2>
        </div>
        <span className={`skill-active-hint${activeSkill ? ' is-active' : ''}`} aria-live="polite">
          {activeSkill ? `${activeSkill} → ${usageMap.get(activeSkill)}` : 'Select a skill'}
        </span>
      </div>
      <div className="skill-grid">
        {skillGroups.map((group) => (
          <div key={group.label}>
            <h3 className="skill-label">{group.label}</h3>
            <ul className="tags">
              {group.items.map((item) => {
                const isSelected = selectedSkill === item;
                const isDimmed = activeSkill !== null && activeSkill !== item;
                return (
                  <li key={item} className={isDimmed ? 'is-dim' : undefined}>
                    <button
                      type="button"
                      className={`skill-chip${isSelected ? ' is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onMouseEnter={() => setHoveredSkill(item)}
                      onMouseLeave={() => setHoveredSkill(null)}
                      onFocus={() => setHoveredSkill(item)}
                      onBlur={() => setHoveredSkill(null)}
                      onClick={() => setSelectedSkill((cur) => (cur === item ? null : item))}
                    >
                      {item}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </article>
  );
}
