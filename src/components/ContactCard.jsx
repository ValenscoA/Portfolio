import { profile } from '../data/portfolio.js';
import { CopyIcon } from './Icons.jsx';

export default function ContactCard({ onCopy }) {
  return (
    <article className="card c-contact">
      <div className="contact-copy">
        <p className="eyebrow">Contact</p>
        <h2 className="contact-title">{profile.contactTitle}</h2>
        <p className="contact-note">{profile.contactNote}</p>
      </div>
      <div className="contact-side">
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
        <div className="contact-links">
          <a className="contact-link" href={profile.github} target="_blank" rel="noreferrer noopener">
            github.com/ValenscoA
          </a>
          <a className="contact-link" href={profile.linkedin} target="_blank" rel="noreferrer noopener">
            LinkedIn
          </a>
          <a className="contact-link" href={profile.resume} target="_blank" rel="noreferrer noopener">
            Resume
          </a>
        </div>
        <p className="contact-loc">{profile.location}</p>
      </div>
    </article>
  );
}
