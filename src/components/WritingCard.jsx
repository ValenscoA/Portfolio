import { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { writing } from '../data/portfolio.js';
import { ChevronIcon } from './Icons.jsx';
import { useMotionPrefs } from './ui/motion-prefs.js';

export default function WritingCard() {
  const { calm } = useMotionPrefs();
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="rail-band c-writing">
      <div>
        <p className="eyebrow">Notes</p>
        <h2 className="card-title" style={{ marginTop: 6 }}>Notes from the build</h2>
      </div>
      <ul className="write-list">
        {writing.map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <li className={`write-item${isOpen ? ' is-open' : ''}`} key={item.title}>
              <button
                type="button"
                className="write-trigger"
                aria-expanded={isOpen}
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
              <AnimatePresence initial={false}>
                {isOpen && item.details?.length > 0 && (
                  <m.ul
                    className="write-details"
                    initial={calm ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={calm ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={calm ? { duration: 0 } : { duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
                  >
                    {item.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </m.ul>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
