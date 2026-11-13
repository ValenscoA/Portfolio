import { nowItems } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';
import { useBlurFade } from './ui/useBlurFade.js';

export default function NowCard() {
  const reveal = useBlurFade();

  return (
    <article
      className={`card c-now ${reveal.className}`.trim()}
      ref={reveal.ref}
      style={reveal.style}
      onAnimationEnd={reveal.onAnimationEnd}
    >
      <CardLight />
      <div>
        <p className="eyebrow">Now</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>What I&rsquo;m working on</h2>
      </div>
      <ul className="now-list">
        {nowItems.map((item, index) => (
          <li className="now-item" key={`${item.label}-${item.title}`}>
            <span className="now-label">
              <span className={`now-dot${index === 0 || index === 2 ? ' is-live' : ''}`} aria-hidden="true" />
              {item.label}
            </span>
            <div className="now-head">
              <strong>{item.title}</strong>
              {item.tag ? <span className="now-tag">{item.tag}</span> : null}
            </div>
            <span className="now-note">{item.note}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
