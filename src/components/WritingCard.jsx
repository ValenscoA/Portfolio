import { writing } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';

export default function WritingCard() {
  return (
    <article className="card c-writing">
      <CardLight />
      <div>
        <p className="eyebrow">Notes</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>Notes from the build</h2>
      </div>
      <ul className="write-list">
        {writing.map((item) => (
          <li className="write-item" key={item.title}>
            <span className="write-date">{item.date}</span>
            <span className="write-title">{item.title}</span>
            <span className="write-note">{item.note}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
