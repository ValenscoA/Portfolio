import { profile } from '../data/portfolio.js';
import { ArrowIcon } from './Icons.jsx';
import CardLight from './CardLight.jsx';

export default function HeroCard({ onShowBoard }) {
  // Both hero buttons are section jumps, so they share one handler rather than
  // one carrying the "rise to the top" behaviour and the other only scrolling.
  // They stay real anchors: middle-click, ctrl-click, "open in new tab" and a
  // JS-less visit all keep working, and only an unmodified left click is taken
  // over — that is the one case where the board can be reordered under the
  // visitor without surprising them.
  const jump = (id) => (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onShowBoard(id);
  };

  return (
    <article className="card c-hero">
      <CardLight />
      <div className="hero-top">
        <p className="eyebrow">{profile.eyebrow}</p>
        <p className="pill">
          <span className="dot" aria-hidden="true" />
          {profile.availability}
        </p>
      </div>
      <div className="hero-copy">
        <h1 id="hero-title">{profile.name}</h1>
        <p className="hero-lead">{profile.lead}</p>
      </div>
      <div className="hero-actions">
        <a className="btn" href="#work" onClick={jump('work')}>
          View selected work
          <ArrowIcon />
        </a>
        <a className="btn btn--quiet" href="#contact" onClick={jump('contact')}>
          Get in touch
        </a>
      </div>
    </article>
  );
}
