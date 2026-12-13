import { useState } from 'react';
import { profile } from '../data/portfolio.js';
import resumePng from '../assets/resume.png';
import resumeWebp from '../assets/resume.webp';
import { ArrowLeftIcon, DownloadIcon } from './Icons.jsx';
import SectionDivider from './SectionDivider.jsx';
import './ResumePage.css';

export function preloadResumeImage() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(resolve);
      } else {
        resolve();
      }
    };
    img.onerror = resolve;
    img.src = resumeWebp;
  });
}

export default function ResumePage({ onBack }) {
  const [printReady, setPrintReady] = useState(false);

  const handleBack = (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onBack?.();
  };

  return (
    <>
      <section className="rail-section" aria-labelledby="resume-title">
        <div className="rail-band resume-head">
          <div className="resume-topbar">
            <a href="/" className="resume-back" onClick={handleBack}>
              <ArrowLeftIcon />
              <span>Back to portfolio</span>
            </a>
            <div className="resume-actions">
              <a
                className="btn btn--quiet"
                href={profile.resumePdf}
                target="_blank"
                rel="noreferrer noopener"
              >
                Open PDF
              </a>
              <button
                type="button"
                className="btn btn--quiet"
                aria-label="Print resume"
                disabled={!printReady}
                onClick={() => window.print()}
              >
                Print
              </button>
              <a
                className="btn"
                href={profile.resumePdf}
                download="Valensco-Aurelius-Resume.pdf"
              >
                <DownloadIcon />
                <span>Download PDF</span>
              </a>
            </div>
          </div>

          <h1 className="sr-only" id="resume-title">
            {profile.name} — Resume
          </h1>

          <div className="resume-viewer">
            <picture>
              <source type="image/webp" srcSet={resumeWebp} />
              <img
                className="resume-pdf-page"
                src={resumePng}
                alt={`${profile.name} resume`}
                width={1836}
                height={2376}
                fetchPriority="high"
                onLoad={() => setPrintReady(true)}
              />
            </picture>
          </div>
        </div>
      </section>

      <SectionDivider />
    </>
  );
}
