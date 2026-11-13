import { useEffect, useState } from 'react';
import { profile } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';
import DecryptedText from './ui/DecryptedText.jsx';
import GlitchText from './ui/GlitchText.jsx';
import TiltSurface from './ui/TiltSurface.jsx';
// Two crops of the same wireframe artwork, one per theme. Both are 16:9 so the
// frame is identical in either mode and swapping themes does not shift the
// layout. The dark file is cropped to the upper band of its source because the
// lower half of that original is pure black; the light file is cropped around
// its own content band and is not simply inverted, so the two are not
// interchangeable. Each is served as WebP with the JPEG behind it, at the size
// the pane actually draws rather than the 2048px the artwork was made at.
import coverDark from '../assets/va-cover-dark.jpg';
import coverDarkWebp from '../assets/va-cover-dark.webp';
import coverLight from '../assets/va-cover-light.jpg';
import coverLightWebp from '../assets/va-cover-light.webp';

const formatKualaLumpurTime = () => {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '';
  }
};

export default function IdentityCard({ theme, revealed = true }) {
  const dark = theme !== 'light';
  const cover = dark ? coverDark : coverLight;
  const coverWebp = dark ? coverDarkWebp : coverLightWebp;
  const [clock, setClock] = useState(formatKualaLumpurTime);

  useEffect(() => {
    const id = setInterval(() => {
      setClock(formatKualaLumpurTime());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <article className="card c-id" aria-label={`About ${profile.name}`}>
      <CardLight />
      <TiltSurface className="id-media" maxTilt={3.5}>
        <picture>
          <source type="image/webp" srcSet={coverWebp} />
          <img
            className="id-media-img"
            src={cover}
            alt=""
            aria-hidden="true"
            width="1200"
            height="675"
            // This cover is the largest thing above the fold, so it is the
            // likely LCP element: ask for it early rather than at the default
            // priority behind the fonts.
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <span className="id-hud id-hud--tl" aria-hidden="true" />
        <span className="id-hud id-hud--tr" aria-hidden="true" />
        <span className="id-hud id-hud--bl" aria-hidden="true" />
        <span className="id-hud id-hud--br" aria-hidden="true" />
        <span className="id-media-tag">
          <DecryptedText text={profile.locationShort} triggerOnMount active={revealed} />
          {clock ? <span className="id-clock"> &middot; {clock}</span> : null}
        </span>
      </TiltSurface>
      <div className="id-copy">
        <p className="eyebrow">{profile.idEyebrow}</p>
        <h2 className="id-name"><GlitchText text={profile.idTitle} /></h2>
        <dl className="id-meta">
          {profile.idMeta.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>
                {item.label === 'GitHub' ? (
                  <a
                    className="id-meta-link"
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <GlitchText text={item.value} />
                  </a>
                ) : (
                  item.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
