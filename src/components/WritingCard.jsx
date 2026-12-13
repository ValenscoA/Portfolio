import { useState } from 'react';
import { writing } from '../data/portfolio.js';
import { articlePath } from '../data/pages.js';
import { ChevronIcon } from './Icons.jsx';

export default function WritingCard() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="rail-band c-writing">
      <h2 className="card-title" id="writing-heading">Notes from the build</h2>
      <ul className="write-list">
        {writing.map((item, index) => {
          const isOpen = openIndex === index;
          const triggerId = `write-trigger-${index}`;
          const panelId = `write-panel-${index}`;
          return (
            <li className={`write-item${isOpen ? ' is-open' : ''}`} key={item.title}>
              <h3 className="write-item-heading">
                <button
                  id={triggerId}
                  type="button"
                  className="write-trigger"
                  aria-expanded={isOpen}
                  aria-controls={item.details?.length > 0 ? panelId : undefined}
                  onClick={() => setOpenIndex((cur) => (cur === index ? -1 : index))}
                >
                  <span className="write-date">{item.date}</span>
                  <span className="write-heading">
                    <span className="write-title">{item.title}</span>
                    <span className={`write-chevron${isOpen ? ' is-open' : ''}`} aria-hidden="true">
                      <ChevronIcon />
                    </span>
                  </span>
                  <span className="write-note">{item.note}</span>
                </button>
              </h3>
              {item.details?.length > 0 && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className={`write-panel${isOpen ? ' is-open' : ''}`}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                >
                  <div className="write-panel-inner">
                    <ul className="write-details">
                      {item.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                    <a className="link-quiet write-link" href={articlePath(item.slug)} aria-label={`Read article: ${item.title}`}>
                      Read article →
                    </a>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
