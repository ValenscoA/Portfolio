import { nowItems } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';

export default function NowCard() {
  return (
    <article className="card c-now">
      <CardLight />
      <div>
        <p className="eyebrow">Now</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>What I&rsquo;m working on</h2>
      </div>
      <ul className="now-list">
        {nowItems.map((item) => (
          <li className="now-item" key={`${item.label}-${item.title}`}>
            <span className="now-label">{item.label}</span>
            <strong>{item.title}</strong>
            <span className="now-note">{item.note}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
