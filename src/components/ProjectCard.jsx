import { ArrowIcon } from './Icons.jsx';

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
    <div className="preview" aria-hidden="true">
      <div className="mk-head">
        <span>Relay &middot; compare</span>
        <span className="mk-pill">Rust SSE</span>
      </div>
      <div className="mk-prompt">
        <span className="mk-prompt-tag">Prompt</span>
        <span>Explain SQLite WAL mode</span>
      </div>
      <div className="mk-relay">
        <div className="mk-relay-col">
          <div className="mk-relay-top">
            <span className="mk-dot mk-dot--pulse" />
            <span>gpt-4.1</span>
            <span className="mk-state is-live">48 tok/s</span>
          </div>
          <div className="mk-relay-text">
            <span>Readers never block writers;</span>
            <span>writes append to -wal first</span>
            <span className="mk-stream-line">
              <span>before checkpoint sync.</span>
              <span className="mk-caret" />
            </span>
          </div>
          <div className="mk-relay-foot">
            <span>142 tok</span>
            <span>0.62s</span>
          </div>
        </div>
        <div className="mk-relay-col">
          <div className="mk-relay-top">
            <span className="mk-dot mk-dot--pulse" />
            <span>deepseek-r1</span>
            <span className="mk-state">36 tok/s</span>
          </div>
          <div className="mk-relay-text">
            <span>WAL separates append log</span>
            <span>from main DB pages for</span>
            <span className="mk-stream-line">
              <span>concurrent read snapshots.</span>
              <span className="mk-caret" />
            </span>
          </div>
          <div className="mk-relay-foot">
            <span>168 tok</span>
            <span>0.89s</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotesPreview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="mk-head">
        <span>Note Manager &middot; workspace</span>
        <span className="mk-pill">
          <span className="mk-pill-dot" />
          SQLite &middot; saved
        </span>
      </div>
      <div className="mk-notes">
        <div className="mk-note-pane">
          <div className="mk-search">
            <span>Search notes...</span>
            <span className="mk-search-key">/</span>
          </div>
          <div className="mk-note-list">
            {[
              ['API Error Spec', true],
              ['SQLite Schema', false],
              ['Release Checklist', false],
            ].map(([title, active]) => (
              <div className={`mk-note-row${active ? ' is-active' : ''}`} key={title}>
                <span className="mk-dot" />
                <span className="mk-note-title">{title}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mk-md-pane">
          <div className="mk-md-head"># API Error Spec</div>
          <div className="mk-md-line">- Always return JSON body</div>
          <div className="mk-md-line">- Validate title &amp; content</div>
          <div className="mk-md-line">- Keep loading &amp; empty states</div>
          <div className="mk-md-line">- Confirm delete actions</div>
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

export function ProjectPreview({ project, interactive = true }) {
  if (!project) return null;
  const Preview = previews[project.preview];

  if (project.image) {
    return (
      <div className={`preview preview--image${project.imageFit === 'contain' ? ' preview--contain' : ''}`}>
        <picture>
          <source type="image/webp" srcSet={project.imageWebp} />
          <img
            src={project.image}
            alt={project.imageAlt ?? `${project.title} preview`}
            width={project.imageWidth}
            height={project.imageHeight}
            loading={interactive ? 'lazy' : 'eager'}
            decoding="async"
            style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
          />
        </picture>
      </div>
    );
  }

  return <Preview />;
}

export default function ProjectCard({ project, onOpenCase }) {
  return (
    <article className="c-project">
      <ProjectPreview project={project} />
      <div className="project-body">
        <div className="project-head">
          <h3>{project.title}</h3>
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
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}
