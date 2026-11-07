import { profile } from '../data/portfolio.js';
import CardLight from './CardLight.jsx';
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

export default function IdentityCard({ theme }) {
  const dark = theme !== 'light';
  const cover = dark ? coverDark : coverLight;
  const coverWebp = dark ? coverDarkWebp : coverLightWebp;

  return (
    <article className="card c-id" aria-label={`About ${profile.name}`}>
      <CardLight />
      <div className="id-media">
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
        <span className="id-media-tag">{profile.locationShort}</span>
      </div>
      <div className="id-copy">
        <p className="eyebrow">{profile.idEyebrow}</p>
        <h2 className="id-name">{profile.idTitle}</h2>
        <dl className="id-meta">
          {profile.idMeta.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
