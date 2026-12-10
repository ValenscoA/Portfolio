import { useState } from 'react';
import { nowItems, profile } from '../data/portfolio.js';
import { ArrowIcon, CopyIcon } from './Icons.jsx';
import PixelMosaicBanner from './PixelMosaicBanner.jsx';
import avatarImg from '../assets/avatar.jpg';
import avatarWebp from '../assets/avatar.webp';

export default function HeroProfile({ theme, onCopyEmail, onJumpSection, onOpenResume }) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const jump = (id) => (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onJumpSection?.(id);
  };

  const openResume = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onOpenResume?.();
  };

  return (
    <div className="hero-profile">
      <PixelMosaicBanner theme={theme} />
      <div className="rail-band hero-body">
        <div className="hero-identity">
          <div className="hero-avatar">
            {avatarFailed ? (
              <span aria-hidden="true">{profile.initials}</span>
            ) : (
              <picture>
                <source type="image/webp" srcSet={avatarWebp} />
                <img
                  className="hero-avatar-img"
                  src={avatarImg}
                  alt={profile.name}
                  width="64"
                  height="64"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setAvatarFailed(true)}
                />
              </picture>
            )}
          </div>
          <div className="hero-heading">
            <h1 id="hero-title">{profile.name}</h1>
            <p className="hero-sub">
              <span>Community Manager @ OpenKodo</span>
              <span className="hero-sub-sep" aria-hidden="true">&middot;</span>
              <span>3rd year CS @ Sunway University</span>
              <span className="hero-sub-sep" aria-hidden="true">&middot;</span>
              <span>{profile.location}</span>
            </p>
          </div>
        </div>

        <p className="hero-lead">{profile.lead}</p>

        <div className="hero-meta-row">
          <a href={profile.github} target="_blank" rel="noreferrer noopener">
            GitHub &#8599;
          </a>
          <span aria-hidden="true">&middot;</span>
          <a href={profile.linkedin} target="_blank" rel="noreferrer noopener">
            LinkedIn &#8599;
          </a>
          <span aria-hidden="true">&middot;</span>
          <a href={profile.x} target="_blank" rel="noreferrer noopener">
            X &#8599;
          </a>
          <span aria-hidden="true">&middot;</span>
          <a href={profile.resume} onClick={openResume}>
            Resume
          </a>
        </div>

        <div className="hero-actions">
          <a className="btn" href="#work" onClick={jump('work')}>
            Selected work
            <ArrowIcon />
          </a>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={onCopyEmail}
            aria-label={`Copy email address ${profile.email}`}
          >
            <CopyIcon />
            <span>{profile.email}</span>
          </button>
        </div>
      </div>

      <div className="now-strip" role="list" aria-label="Current status">
        {nowItems.map((item, index) => (
          <div key={item.label} role="listitem" className="now-cell">
            <span className="now-label">
              <span
                className={`now-dot${index === 0 || index === 2 ? ' is-live' : ''}`}
                aria-hidden="true"
              />
              {item.label}
            </span>
            <strong className="now-cell-title">{item.title}</strong>
            <span className="now-cell-note">{item.note}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
