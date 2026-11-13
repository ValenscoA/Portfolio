import { ArrowIcon } from './Icons.jsx';
import CardLight from './CardLight.jsx';
import BorderBeam from './ui/BorderBeam.jsx';
import GitHubStarButton from './ui/GitHubStarButton.jsx';
import GlitchText from './ui/GlitchText.jsx';
import TiltSurface from './ui/TiltSurface.jsx';
import { useBlurFade } from './ui/useBlurFade.js';

const chartHeights = [38, 62, 50, 84, 58, 100, 70];
const chartOn = [1, 3, 5];

function CarbonPreview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="mk-head">
        <span>Session &middot; estimate</span>
        <span className="mk-pill">&asymp; 239 g</span>
      </div>
      <div className="mk-chart">
        {chartHeights.map((height, index) => (
          <span
            key={index}
            className={chartOn.includes(index) ? 'is-on' : undefined}
            style={{ '--h': `${height}%` }}
          />
        ))}
      </div>
      <div className="mk-rows">
        {[
          ['cache · 8.06M', 94],
          ['output · 113k', 14],
          ['input · 215k', 24],
        ].map(([label, width]) => (
          <div className="mk-row" key={label}>
            <span className="mk-dot" />
            <span className="mk-bar" style={{ flex: '0 0 auto', width: `${width}%` }} />
            <span className="mk-amt">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function KovePreview() {
  return (
    <div className="preview preview--island" aria-hidden="true">
      <div className="mk-head">
        <span>Kove &middot; macOS</span>
        <span className="mk-pill">Notch</span>
      </div>
      <div className="mk-island-stage">
        <div className="mk-island">
          <span className="mk-island-art" />
          <span className="mk-island-copy">
            <strong>Apple Music</strong>
            <span>Kove &middot; now playing</span>
          </span>
          <span className="mk-island-bars">
            <i /><i /><i />
          </span>
        </div>
        <div className="mk-island-panel">
          <div className="mk-row">
            <span className="mk-avatar">CC</span>
            <div className="mk-lines"><i /><i /></div>
            <span className="mk-state is-live">5h</span>
          </div>
          <div className="mk-row">
            <span className="mk-avatar">WK</span>
            <div className="mk-lines"><i /><i /></div>
            <span className="mk-state">week</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function RelayPreview() {
  return (
    <div className="preview preview--short" aria-hidden="true">
      <div className="mk-head">
        <span>Relay &middot; compare</span>
        <span className="mk-pill">Local-first</span>
      </div>
      <div className="mk-relay">
        {[
          ['model-a', '48 tok/s'],
          ['model-b', '36 tok/s'],
        ].map(([model, speed], index) => (
          <div className="mk-relay-col" key={model}>
            <div className="mk-relay-top">
              <span className="mk-dot mk-dot--pulse" />
              <span>{model}</span>
              <span className="mk-state is-live">{speed}</span>
            </div>
            <div className="mk-text">
              <i style={{ '--w': '92%' }} />
              <i style={{ '--w': '74%' }} />
              <span className="mk-stream-line">
                <i style={{ '--w': index === 0 ? '84%' : '62%' }} />
                <span className="mk-caret" />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotesPreview() {
  return (
    <div className="preview preview--short" aria-hidden="true">
      <div className="mk-head">
        <span>Note Manager &middot; notes</span>
        <span className="mk-pill">
          <span className="mk-pill-dot" />
          SQLite &middot; synced
        </span>
      </div>
      <div className="mk-notes">
        <div className="mk-note-list">
          {[0, 1, 2].map((row) => (
            <div className={`mk-note-row${row === 0 ? ' is-active' : ''}`} key={row}>
              <span className="mk-dot" />
              <div className="mk-lines"><i /><i /></div>
            </div>
          ))}
        </div>
        <div className="mk-text">
          {[92, 78, 88, 64, 84].map((width) => (
            <i key={width} style={{ '--w': `${width}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const previews = {
  carbon: CarbonPreview,
  kove: KovePreview,
  relay: RelayPreview,
  notes: NotesPreview,
};

export default function ProjectCard({ project, innerRef, revealDelay = 0, onOpenCase }) {
  const Preview = previews[project.preview];
  const reveal = useBlurFade({ delay: revealDelay });

  const setRefs = (node) => {
    reveal.ref.current = node;
    if (typeof innerRef === 'function') innerRef(node);
    else if (innerRef) innerRef.current = node;
  };

  return (
    <article
      className={`card c-project ${reveal.className}`.trim()}
      ref={setRefs}
      style={reveal.style}
      onAnimationEnd={reveal.onAnimationEnd}
    >
      <CardLight />
      <BorderBeam variant="card" hoverOnly />
      {project.image ? (
        <TiltSurface
          className={`preview preview--image${project.imageFit === 'contain' ? ' preview--contain' : ''}`}
          maxTilt={3}
        >
          <picture>
            <source type="image/webp" srcSet={project.imageWebp} />
            <img
              src={project.image}
              alt={project.imageAlt ?? `${project.title} preview`}
              width={project.imageWidth}
              height={project.imageHeight}
              loading="lazy"
              decoding="async"
              style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
            />
          </picture>
          {project.badge ? <span className="preview-badge">{project.badge}</span> : null}
        </TiltSurface>
      ) : (
        <TiltSurface maxTilt={2.5}>
          <Preview />
        </TiltSurface>
      )}
      <div className="project-body">
        <div className="project-head">
          <h3><GlitchText text={project.title} /></h3>
          <span className="project-year">{project.year}</span>
        </div>
        <p className="project-desc">{project.description}</p>
        <ul className="tags">
          {project.stack.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
        <div className="project-links">
          <button className="link-btn" type="button" onClick={() => onOpenCase(project.id)}>
            Read case study
            <ArrowIcon />
          </button>
          {project.links.map((link) => (
            <a
              key={link.label}
              className="link-quiet"
              href={link.href}
              target="_blank"
              rel="noreferrer noopener"
            >
              <GlitchText text={link.label} />
            </a>
          ))}
          {project.repo && (
            <GitHubStarButton repo={project.repo} initialStars={project.stars} />
          )}
        </div>
      </div>
    </article>
  );
}
