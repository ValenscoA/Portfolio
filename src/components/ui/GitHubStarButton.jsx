import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { useMotionPrefs } from './motion-prefs.js';

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300];

const readStarred = (repo) => {
  try {
    return localStorage.getItem(`va-starred:${repo}`) === '1';
  } catch {
    return false;
  }
};

const readCachedStars = (repo) => {
  try {
    const raw = sessionStorage.getItem(`va-gh-stars:${repo}`);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Interactive GitHub Star pill with live stargazer count, radial burst
 * particles, spring star icon, and slot-machine count roll.
 */
export default function GitHubStarButton({ repo, initialStars = 0 }) {
  const { calm } = useMotionPrefs();
  const [baseStars, setBaseStars] = useState(() => readCachedStars(repo) ?? initialStars);
  const [starred, setStarred] = useState(() => readStarred(repo));
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    const cached = readCachedStars(repo);
    if (cached !== null) {
      setBaseStars(cached);
      return undefined;
    }

    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${repo}`, {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.stargazers_count === 'number') {
          setBaseStars(data.stargazers_count);
          try {
            sessionStorage.setItem(`va-gh-stars:${repo}`, String(data.stargazers_count));
          } catch {
            /* storage may be unavailable */
          }
        }
      })
      .catch(() => {
        /* fallback to seeded initialStars when offline or rate-limited */
      });

    return () => controller.abort();
  }, [repo]);

  const total = baseStars + (starred ? 1 : 0);

  const toggleStar = () => {
    const next = !starred;
    setStarred(next);
    if (next && !calm) {
      setBurstKey((k) => k + 1);
    }
    try {
      if (next) localStorage.setItem(`va-starred:${repo}`, '1');
      else localStorage.removeItem(`va-starred:${repo}`);
    } catch {
      /* storage may be unavailable */
    }
  };

  return (
    <button
      type="button"
      className={`gh-star-btn${starred ? ' is-starred' : ''}`}
      aria-pressed={starred}
      aria-label={`${starred ? 'Unstar' : 'Star'} ${repo} on GitHub (${total} stars)`}
      onClick={toggleStar}
    >
      <svg className="gh-logo-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.05 11.05 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
      <span className="gh-star-icon-wrap" aria-hidden="true">
        <m.svg
          className="gh-star-svg"
          viewBox="0 0 24 24"
          fill={starred ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={
            calm
              ? undefined
              : starred
                ? { scale: [1, 1.38, 0.94, 1], rotate: [0, -14, 8, 0] }
                : { scale: 1, rotate: 0 }
          }
          transition={{ duration: 0.42, ease: [0.22, 0.61, 0.36, 1] }}
        >
          <polygon points="12 2.5 14.9 8.4 21.4 9.3 16.7 13.9 17.8 20.4 12 17.3 6.2 20.4 7.3 13.9 2.6 9.3 9.1 8.4 12 2.5" />
        </m.svg>
        {burstKey > 0 && !calm && (
          <span className="gh-star-burst" key={burstKey}>
            <span className="gh-star-ring" />
            {SPARK_ANGLES.map((angle) => (
              <span
                key={angle}
                className="gh-star-spark"
                style={{ '--angle': `${angle}deg` }}
              />
            ))}
          </span>
        )}
      </span>
      <span className="gh-star-label">{starred ? 'Starred' : 'Star'}</span>
      <span className="gh-star-sep" aria-hidden="true" />
      <span className="gh-star-count-wrap">
        <AnimatePresence mode="popLayout" initial={false}>
          <m.span
            key={total}
            className="gh-star-count"
            initial={calm ? false : { opacity: 0, y: starred ? 9 : -9 }}
            animate={{ opacity: 1, y: 0 }}
            exit={calm ? { opacity: 0 } : { opacity: 0, y: starred ? -9 : 9 }}
            transition={calm ? { duration: 0 } : { duration: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
          >
            {total}
          </m.span>
        </AnimatePresence>
      </span>
    </button>
  );
}
