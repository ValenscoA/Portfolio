import { useEffect, useRef } from 'react';
import { CloseIcon } from './Icons.jsx';

export default function CaseDialog({ caseStudy, onClose }) {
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
    }
  }, [caseStudy]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const close = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    else onClose();
  };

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
          <p className="dialog-summary">{caseStudy.summary}</p>
          <p className="dialog-sub">What I did</p>
          <ul className="dialog-points">
            {caseStudy.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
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
        </div>
      )}
    </dialog>
  );
}
