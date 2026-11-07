import { experience } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';

export default function ExperienceCard() {
  return (
    <article className="card c-exp">
      <CardLight />
      <div>
        <p className="eyebrow">Track record</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>Studying and shipping</h2>
      </div>
      <ol className="timeline">
        {experience.map((item) => (
          <li className="tl-item" key={item.role}>
            <span className="tl-year">{item.year}</span>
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
