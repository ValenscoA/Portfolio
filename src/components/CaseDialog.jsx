import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ProjectFacts from './ProjectFacts.jsx';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './Icons.jsx';
import { ProjectPreview } from './ProjectCard.jsx';
import { Kbd } from './ui/Kbd.jsx';
import editorRecording from '../assets/note-editor.mp4';
import editorPoster from '../assets/note-editor.png';

export default function CaseDialog({
  project,
  caseStudy,
  caseIndex = 0,
  caseCount = 0,
  onMove,
  onCopyLink,
  onClose,
}) {
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const progressRef = useRef(null);
  const [shareStatus, setShareStatus] = useState('');
  useEffect(() => {
    if (!shareStatus) return;
    const timer = setTimeout(() => setShareStatus(''), 2200);
    return () => clearTimeout(timer);
  }, [shareStatus]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    setShareStatus('');
    if (!caseStudy) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    dialog.scrollTop = 0;

    const progress = progressRef.current;
    let range = 0;
    const updateProgress = () => {
      const fraction = range > 0 ? Math.min(1, Math.max(0, dialog.scrollTop / range)) : 0;
      progress.style.transform = `scaleX(${fraction})`;
    };
    // The dialog scrolls; its contents can also resize as project facts arrive.
    const observer = new ResizeObserver(() => {
      range = dialog.scrollHeight - dialog.clientHeight;
      updateProgress();
    });
    observer.observe(dialog);
    observer.observe(contentRef.current);
    dialog.addEventListener('scroll', updateProgress, { passive: true });
    return () => {
      observer.disconnect();
      dialog.removeEventListener('scroll', updateProgress);
      progress.style.transform = '';
    };
  }, [caseStudy]);

  useEffect(() => {
    if (!caseStudy || caseCount <= 1) return undefined;

    const onKeyDown = (event) => {
      if (event.target.closest?.('input, textarea, select, [contenteditable], .dialog-media')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      onMove(event.key === 'ArrowLeft' ? -1 : 1);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [caseCount, caseStudy, onMove]);

  const counterLabel =
    caseCount > 0
      ? `${String(caseIndex + 1).padStart(2, '0')} / ${String(caseCount).padStart(2, '0')}`
      : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="case-title"
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div ref={progressRef} className="dialog-progress" aria-hidden="true" />
      {caseStudy && (
        <div ref={contentRef} className="dialog-inner">
          <div className="dialog-head">
            <div>
              <p className="eyebrow">{caseStudy.kicker}</p>
              <h2 className="dialog-title" id="case-title">{caseStudy.title}</h2>
            </div>
            <button
              type="button"
              className="dialog-share"
              aria-live="polite"
              onClick={async () => {
                const ok = await onCopyLink(dialogRef.current);
                setShareStatus(ok ? 'Copied!' : 'Copy failed');
              }}
            >
              {shareStatus || 'Copy link'}
            </button>
            <button className="icon-btn" type="button" aria-label="Close case study" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
          {project && (
            <div className="dialog-media">
              <ProjectPreview project={project} interactive={false} />
              {project.id === 'notemanager' && (
                <details className="editor-recording" onToggle={({ currentTarget }) => {
                  if (!currentTarget.open) currentTarget.querySelector('video').pause();
                }}>
                  <summary>Screen recording · 8s</summary>
                  <video src={editorRecording} poster={editorPoster} width="736" height="414" controls playsInline preload="none"
                    aria-label="Silent recording: drafting a Weekend in Penang note, adding a title and two plans for Saturday morning." />
                </details>
              )}
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {`Viewing ${caseStudy.title}, case study ${caseIndex + 1} of ${caseCount}`}
          </p>
          <h3 className="dialog-sub">Problem</h3>
          <p className="dialog-summary">{caseStudy.problem}</p>
          <h3 className="dialog-sub">Solution</h3>
          <p className="dialog-summary">{caseStudy.solution}</p>
          <h3 className="dialog-sub">Technical decisions</h3>
          <ul className="dialog-points">
            {caseStudy.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <h3 className="dialog-sub">Result</h3>
          <p className="dialog-summary">{caseStudy.result}</p>
          <ProjectFacts project={project} />
          <ul className="tags">
            {caseStudy.stack.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
          {caseStudy.links?.length > 0 && (
            <div className="dialog-links">
              {caseStudy.links.map((link) => (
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
          )}
          {caseCount > 1 && (
            <div className="dialog-footer">
              <button type="button" className="dialog-nav-btn" onClick={() => onMove(-1)}>
                <ChevronLeftIcon />
                <span>Previous</span>
                <Kbd size="sm" className="dialog-nav-kbd" listenKey="ArrowLeft" aria-hidden="true">&larr;</Kbd>
              </button>
              <span className="dialog-counter">{counterLabel}</span>
              <button type="button" className="dialog-nav-btn" onClick={() => onMove(1)}>
                <Kbd size="sm" className="dialog-nav-kbd" listenKey="ArrowRight" aria-hidden="true">&rarr;</Kbd>
                <span>Next</span>
                <ChevronRightIcon />
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
