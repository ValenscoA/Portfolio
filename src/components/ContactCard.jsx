import { profile } from '../data/portfolio.js';
import { CopyIcon } from './Icons.jsx';
import BorderBeam from './ui/BorderBeam.jsx';
import GlitchText from './ui/GlitchText.jsx';
import Magnet from './ui/Magnet.jsx';
import { useBlurFade } from './ui/useBlurFade.js';

export default function ContactCard({ onCopy }) {
  const reveal = useBlurFade();

  return (
    <article
      className={`card c-contact ${reveal.className}`.trim()}
      ref={reveal.ref}
      style={reveal.style}
      onAnimationEnd={reveal.onAnimationEnd}
    >
      <BorderBeam variant="contact" />
      <div className="contact-copy">
        <p className="eyebrow">Contact</p>
        <h2 className="contact-title"><GlitchText text={profile.contactTitle} /></h2>
        <p className="contact-note">{profile.contactNote}</p>
      </div>
      <div className="contact-side">
        <Magnet>
          <button
            className="btn"
            type="button"
            onClick={onCopy}
            aria-label={`Copy email address ${profile.email}`}
          >
            <CopyIcon />
            {/* Wrapped so the hover underline hugs the address instead of running
                under the icon and the gap beside it. */}
            <span className="btn-label">{profile.email}</span>
          </button>
        </Magnet>
        <div className="contact-links">
          <a className="contact-link" href={profile.github} target="_blank" rel="noreferrer noopener">
            <GlitchText text="github.com/ValenscoA" /> <span className="contact-arrow" aria-hidden="true">&#8599;</span>
          </a>
          <a className="contact-link" href={profile.linkedin} target="_blank" rel="noreferrer noopener">
            <GlitchText text="LinkedIn" /> <span className="contact-arrow" aria-hidden="true">&#8599;</span>
          </a>
          <a className="contact-link" href={profile.resume} target="_blank" rel="noreferrer noopener">
            <GlitchText text="Resume" /> <span className="contact-arrow" aria-hidden="true">&#8599;</span>
          </a>
        </div>
        <p className="contact-loc">
          <span className="dot dot-pulse" aria-hidden="true" />
          Response time &lt; 24h &middot; {profile.location}
        </p>
      </div>
    </article>
  );
}
