import { useEffect, useRef } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './Icons.jsx';
import { ProjectPreview } from './ProjectCard.jsx';
import { Kbd } from './ui/Kbd.jsx';

export default function CaseDialog({
  project,
  caseStudy,
  caseIndex = 0,
  caseCount = 0,
  onPrev,
  onNext,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (caseStudy && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.scrollTop = 0;
    } else if (!caseStudy && dialog.open) {
      dialog.close();
    } else if (caseStudy && dialog.open) {
      dialog.scrollTop = 0;
    }
  }, [caseStudy]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  useEffect(() => {
    if (!caseStudy || caseCount <= 1) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPrev?.();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNext?.();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [caseCount, caseStudy, onNext, onPrev]);

  const close = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    else onClose();
  };

  const counterLabel =
    caseCount > 0
      ? `${String(caseIndex + 1).padStart(2, '0')} / ${String(caseCount).padStart(2, '0')}`
      : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="case-title"
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
    >
      {caseStudy && (
        <div className="dialog-inner">
          <div className="dialog-head">
            <div>
              <p className="eyebrow">{caseStudy.kicker}</p>
              <h2 className="dialog-title" id="case-title">{caseStudy.title}</h2>
            </div>
            <button className="icon-btn" type="button" aria-label="Close case study" onClick={close}>
              <CloseIcon />
            </button>
          </div>
          {project && (
            <div className="dialog-media">
              <ProjectPreview project={project} interactive={false} />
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
              <button type="button" className="dialog-nav-btn" onClick={onPrev}>
                <ChevronLeftIcon />
                <span>Previous</span>
                <Kbd size="sm" className="dialog-nav-kbd" listenKey="ArrowLeft" aria-hidden="true">&larr;</Kbd>
              </button>
              <span className="dialog-counter">{counterLabel}</span>
              <button type="button" className="dialog-nav-btn" onClick={onNext}>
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
