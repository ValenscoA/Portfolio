import { Fragment } from 'react';
import { useMotionPrefs } from './motion-prefs.js';

/**
 * React Bits-style word-by-word blur-to-sharp entrance.
 * Starts when `active` flips true (synced with the boot Loader exit) so the
 * animation plays as the page reveals rather than behind the loader.
 */
export default function BlurText({ text, active = true, delayStep = 90 }) {
  const { tier, calm } = useMotionPrefs();
  const words = text.split(' ');

  if (calm) {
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
