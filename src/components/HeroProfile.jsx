import { useImageLoad } from './useImageLoad.js';
import { profile } from '../data/portfolio.js';
import { ArrowIcon, CopyIcon } from './Icons.jsx';
import PixelMosaicBanner from './PixelMosaicBanner.jsx';
import avatarImg from '../assets/avatar.jpg';
import avatarWebp from '../assets/avatar.webp';

export default function HeroProfile({ theme, copied, onCopyEmail, onJumpSection, onOpenResume }) {
  const avatar = useImageLoad();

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
            {!avatar.ready && <span aria-hidden="true">{profile.initials}</span>}
            {!avatar.failed && (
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
                  {...avatar.imageProps}
                />
              </picture>
            )}
          </div>
          <div className="hero-heading">
            <h1 id="hero-title">{profile.name}</h1>
            <p className="hero-sub">
              <span>Community Manager @ OpenKodo</span>
              <span className="hero-sub-sep" aria-hidden="true">&middot;</span>
              <span>CS @ Sunway University</span>
            </p>
          </div>
        </div>

        <p className="hero-lead">{profile.lead}</p>

        <div className="hero-meta-row">
          <a href={profile.github} target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
          <span aria-hidden="true">&middot;</span>
          <a href={profile.linkedin} target="_blank" rel="noreferrer noopener">
            LinkedIn
          </a>
          <span aria-hidden="true">&middot;</span>
          <a href={profile.x} target="_blank" rel="noreferrer noopener">
            X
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
            <CopyIcon copied={copied} />
            <span>{profile.email}</span>
          </button>
          <a className="hero-collab" href="#contact" onClick={jump('contact')}>
            <span className="dot" aria-hidden="true" />
            Open to collaboration
          </a>
        </div>
      </div>
    </div>
  );
}
