import { Fragment, useEffect, useState } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * React Bits-style word-by-word blur-to-sharp entrance.
 * Starts when `active` flips true (synced with the boot Loader exit) and
 * unwraps back to plain text once settled so no span layers remain.
 */
export default function BlurText({ text, active = true, delayStep = 90 }) {
  const { tier, calm } = useMotionPrefs();
  const [settled, setSettled] = useState(false);
  const words = text.split(' ');

  useEffect(() => {
    if (calm || !active || settled) return undefined;
    const totalMs = Math.max(0, words.length - 1) * delayStep + 520;
    const id = setTimeout(() => setSettled(true), totalMs);
    return () => clearTimeout(id);
  }, [active, calm, delayStep, settled, words.length]);

  if (calm || settled) {
    return <>{text}</>;
  }

  return (
    <>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span
            className={`ui-blur-word${active ? ' is-in' : ''}${tier === 'medium' ? ' is-lite' : ''}`}
            style={{ '--blur-delay': `${index * delayStep}ms` }}
          >
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </>
  );
}
