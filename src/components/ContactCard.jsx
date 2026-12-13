import { profile } from '../data/portfolio.js';
import { CopyIcon } from './Icons.jsx';
import LocalStatus from './LocalStatus.jsx';

export default function ContactCard({ onCopy, copied }) {
  return (
    <div className="rail-band c-contact">
      <div className="contact-copy">
        <h2 className="contact-title" id="contact-heading">{profile.contactTitle}</h2>
        <p className="contact-note">{profile.contactNote}</p>
      </div>
      <div className="contact-side">
        <button
          className="btn"
          type="button"
          onClick={onCopy}
          aria-label={`Copy email address ${profile.email}`}
        >
          <CopyIcon copied={copied} />
          <span>{profile.email}</span>
        </button>
        <LocalStatus />
      </div>
    </div>
  );
}
