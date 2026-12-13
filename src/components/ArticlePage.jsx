import { useEffect, useState } from 'react';
import { projects } from '../data/portfolio.js';
import { projectPath } from '../data/pages.js';
import './ArticlePage.css';

export default function ArticlePage({ article, onBack, onCopy }) {
  const project = projects.find(({ id }) => id === article.projectId);
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <article className="rail-section rail-band build-note" aria-labelledby="article-title">
      <nav aria-label="Article actions">
        <a className="link-quiet" href="/#writing" onClick={(event) => {
          if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onBack();
        }}>← All notes</a>
        <button type="button" className="btn btn--quiet" aria-live="polite"
          onClick={async () => setStatus(await onCopy() ? 'Copied!' : 'Copy failed')}>
          {status || 'Copy link'}
        </button>
      </nav>
      <header>
        <p className="eyebrow">Build note · {article.date}</p>
        <h1 id="article-title">{article.title}</h1>
        <p>{article.note}</p>
      </header>
      {article.sections.map(({ heading, text }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{text}</p>
        </section>
      ))}
      <footer>
        <a className="btn" href={projectPath(project.id)}>View {project.title} case study →</a>
      </footer>
    </article>
  );
}
