import { useEffect, useRef, useState } from 'react';
import { ArrowIcon, GitHubIcon } from './Icons.jsx';
import ProjectFacts from './ProjectFacts.jsx';
import { projectPath } from '../data/pages.js';
import { CarbonPreview, KovePreview, NotesPreview, RelayPreview, SigilNestPreview } from './ProductPreviews.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

const previews = {
  kove: KovePreview,
  carbon: CarbonPreview,
  relay: RelayPreview,
  notes: NotesPreview,
  sigilnest: SigilNestPreview,
};

function formatLinkLabel(label) {
  if (label === 'Live demo') return 'Live';
  if (label === 'GitHub') return 'Code';
  return label;
}

function PreviewStage({ project, interactive, active }) {
  const stage = useRef(null);
  const { calm, tier } = useMotionPrefs();
  const [autoplay, setAutoplay] = useState(false);

  useEffect(() => {
    if (calm) return;

    if (!interactive) {
      // Let the card-to-case transition finish before starting the demo.
      const timer = window.setTimeout(() => setAutoplay(true), 500);
      return () => window.clearTimeout(timer);
    }

    const phone = window.matchMedia('(max-width: 640px), (hover: none)');
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.55) return;
      setAutoplay(true);
      observer.disconnect();
    }, { threshold: 0.55 });

    const sync = () => {
      if (phone.matches) {
        observer.observe(stage.current);
      } else {
        observer.disconnect();
        setAutoplay(false);
      }
    };
    sync();
    phone.addEventListener('change', sync);
    return () => {
      phone.removeEventListener('change', sync);
      observer.disconnect();
    };
  }, [calm, interactive]);

  const Preview = previews[project.preview];
  const playing = !calm && (active || autoplay);
  return (
    <div ref={stage} className={interactive ? 'preview-stage' : 'preview-stage preview-stage--demo'}>
      <div className={`preview-window preview-window--ui${playing ? ' is-playing' : ''}`}>
        <Preview playing={playing} tier={tier} calm={calm} demo={!interactive} />
      </div>
    </div>
  );
}

export function ProjectPreview({ project, interactive = true, onOpenCase, active = false }) {
  if (!project) return null;
  const stage = (
    <PreviewStage key={project.id} project={project} interactive={interactive} active={active} />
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
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <article
      className="c-project"
      onPointerEnter={(event) => setHovered(event.pointerType !== 'touch')}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <ProjectPreview project={project} onOpenCase={onOpenCase} active={hovered || focused} />
      <div className="project-body">
        <h3 className="project-title">{project.title}</h3>
        <p className="project-desc">{project.description}</p>
        <p className="project-stack">{project.stack.join(' · ')}</p>
        <ProjectFacts project={project} />
        <div className="project-actions">
          <a
            className="link-btn"
            href={projectPath(project.id)}
            aria-label={`View ${project.title} case study`}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onOpenCase(project.id);
            }}
          >
            View case study <ArrowIcon />
          </a>
          {project.links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`${project.title} — ${formatLinkLabel(label)} (opens in new tab)`}
            >
              {label === 'GitHub' && <GitHubIcon />}
              {formatLinkLabel(label)}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}
