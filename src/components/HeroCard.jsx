import { profile } from '../data/portfolio.js';
import { ArrowIcon } from './Icons.jsx';
import CardLight from './CardLight.jsx';
import AnimatedShinyText from './ui/AnimatedShinyText.jsx';
import BlurText from './ui/BlurText.jsx';
import Magnet from './ui/Magnet.jsx';
import WordRotate from './ui/WordRotate.jsx';

export default function HeroCard({ onShowBoard, revealed = true }) {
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
          <span className="dot dot-pulse" aria-hidden="true" />
          <AnimatedShinyText>{profile.availability}</AnimatedShinyText>
        </p>
      </div>
      <div className="hero-copy">
        <h1 id="hero-title">
          <BlurText text={profile.name} active={revealed} />
        </h1>
        <div className="hero-role-row">
          <span className="hero-role-prefix">Focus</span>
          <WordRotate words={profile.heroRoles} />
        </div>
        <p className="hero-lead">{profile.lead}</p>
      </div>
      <div className="hero-actions">
        <Magnet>
          <a className="btn" href="#work" onClick={jump('work')}>
            View selected work
            <ArrowIcon />
          </a>
        </Magnet>
        <a className="btn btn--quiet" href="#contact" onClick={jump('contact')}>
          Get in touch
        </a>
      </div>
    </article>
  );
}
