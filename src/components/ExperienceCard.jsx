import { experience } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';
import { useBlurFade } from './ui/useBlurFade.js';

export default function ExperienceCard() {
  const reveal = useBlurFade();

  return (
    <article
      className={`card c-exp ${reveal.className}`.trim()}
      ref={reveal.ref}
      style={reveal.style}
      onAnimationEnd={reveal.onAnimationEnd}
    >
      <CardLight />
      <div>
        <p className="eyebrow">Track record</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>Studying and shipping</h2>
      </div>
      <ol className="timeline">
        {experience.map((item, index) => (
          <li className="tl-item" key={item.role}>
            <span className="tl-year">
              <span className={`tl-node${index === 0 ? ' is-live' : ''}`} aria-hidden="true" />
              {item.year}
            </span>
            <div className="tl-body">
              <h3>{item.role}</h3>
              <p>{item.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
