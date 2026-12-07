import { GitHubIcon } from './Icons.jsx';
import TechIcon from './TechIcons.jsx';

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
  relay: RelayPreview,
  notes: NotesPreview,
};

function formatLinkLabel(label) {
  if (label === 'Live demo') return 'Live';
  if (label === 'GitHub') return 'Code';
  return label;
}

function orderProjectLinks(links = []) {
  const nonGithub = [];
  const github = [];
  for (const link of links) {
    if (link.label === 'GitHub') github.push(link);
    else nonGithub.push(link);
  }
  return [...nonGithub, ...github];
}

export function ProjectPreview({ project, interactive = true, onOpenCase }) {
  if (!project) return null;
  const Preview = previews[project.preview];

  const windowClass = [
    'preview-window',
    project.image
      ? `preview-window--image${project.imageFit === 'contain' ? ' preview-window--contain' : ''}`
      : 'preview-window--ui',
    project.id === 'kove' ? ' preview-window--kove' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const stage = (
    <div className="preview-stage">
      <div className={windowClass}>
        {project.image ? (
          <picture>
            <source type="image/webp" srcSet={project.imageWebp} />
            <img
              src={project.image}
              alt={project.imageAlt ?? `${project.title} preview`}
              width={project.imageWidth}
              height={project.imageHeight}
              loading={interactive ? 'lazy' : 'eager'}
              decoding="async"
              style={
                project.imageFit !== 'contain' && project.imagePosition
                  ? { objectPosition: project.imagePosition }
                  : undefined
              }
            />
          </picture>
        ) : (
          Preview ? <Preview /> : null
        )}
      </div>
    </div>
  );

  if (interactive && onOpenCase) {
    return (
      <button
        type="button"
        className="preview-trigger"
        tabIndex={-1}
        onClick={() => onOpenCase(project.id)}
        aria-label={`Open ${project.title} case study`}
      >
        {stage}
      </button>
    );
  }

  return stage;
}

export default function ProjectCard({ project, onOpenCase }) {
  const orderedLinks = orderProjectLinks(project.links);

  return (
    <article className="c-project">
      <ProjectPreview project={project} onOpenCase={onOpenCase} />
      <div className="project-body">
        <div className="project-head">
          <h3 className="project-title">
            <button
              type="button"
              className="project-title-btn link-btn"
              aria-label={`Open ${project.title} case study`}
              onClick={() => onOpenCase(project.id)}
            >
              <span className="project-title-text">{project.title}</span>
            </button>
          </h3>
          {orderedLinks.length > 0 && (
            <div className="project-actions">
              {orderedLinks.map((link) => {
                const isGitHub = link.label === 'GitHub';
                const shortLabel = formatLinkLabel(link.label);
                return (
                  <a
                    key={link.label}
                    className="project-pill"
                    href={link.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`${project.title} — ${shortLabel} (opens in new tab)`}
                  >
                    {isGitHub && <GitHubIcon />}
                    <span>{shortLabel}</span>
                  </a>
                );
              })}
            </div>
          )}
        </div>
        <p className="project-desc" title={project.description}>
          {project.description}
        </p>
        <ul className="project-stack">
          {project.stack.map((tech) => (
            <li key={tech}>
              <TechIcon name={tech} />
              <span>{tech}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
