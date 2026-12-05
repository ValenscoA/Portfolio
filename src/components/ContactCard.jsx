import { profile } from '../data/portfolio.js';
import { CopyIcon } from './Icons.jsx';

export default function ContactCard({ onCopy }) {
  return (
    <div className="rail-band c-contact">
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
          <span>{profile.email}</span>
        </button>
        <p className="contact-loc">
          <span className="dot dot-pulse" aria-hidden="true" />
          {profile.location}
        </p>
      </div>
    </div>
  );
}
