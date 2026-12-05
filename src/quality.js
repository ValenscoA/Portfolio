// Rendering tier: how much of the glass is worth drawing on this machine.
//
// The page's identity is glass, grain and a light that follows the pointer, and
// all three are expensive in a way that does not show on a fast GPU: a pane
// with backdrop-filter has to re-blur whatever moves behind it, and the grain
// layer has to re-blend. On a weak device that is the difference between
// scrolling smoothly and watching it stutter.
//
// The tier is decided twice. `index.html` sets a first guess from hardware
// hints before the first paint, so nothing flashes into a cheaper look. This
// module then watches real frame time and steps the page down when the hints
// were wrong (a fast CPU with a slow iGPU, a browser throttling a background
// tab's neighbour). A downgrade is remembered for three days — long enough that
// a weak device is not re-learning itself on every visit, short enough that a
// laptop which was busy for a few minutes is not stuck with the cheap look for
// a week.
//
// Upgrades are deliberately not automatic. Changing the look under someone's
// hand mid-scroll is worse than a page that stays slightly cheap.

const STORAGE_KEY = 'va-quality';

// A frame budget, not a frame rate: 24ms of p75 frame time is roughly 41fps,
// which is where scrolling starts to read as uneven. The second threshold is
// where it reads as broken.
const MEDIUM_AT_MS = 24;
const LOW_AT_MS = 34;

// Two bad windows in a row, so one heavy paint (a theme flip, a dialog opening)
// cannot demote a machine that is otherwise keeping up.
const WINDOW_FRAMES = 90;
const WINDOWS_BEFORE_DEMOTION = 2;
const MAX_WINDOWS = 4;

export const QUALITY_EVENT = 'va:quality';

export function currentTier() {
  return document.documentElement.dataset.quality || 'high';
}

/**
 * True when the visit carries an explicit `?quality=` choice. Such a visit is
 * never demoted or remembered: the point of the parameter is to decide the look
 * by hand, and a watchdog that overrules it two seconds later makes the escape
 * hatch useless.
 */
export function isTierPinned() {
  try {
    const value = new URLSearchParams(window.location.search).get('quality');
    return value === 'high' || value === 'medium' || value === 'low';
  } catch {
    return false;
  }
}

export function setTier(next, reason = '') {
  const root = document.documentElement;
  if (!next || root.dataset.quality === next) return;
  root.dataset.quality = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ tier: next, at: Date.now(), reason }));
  } catch {
    /* storage may be unavailable; the tier still applies to this visit */
  }
  window.dispatchEvent(new CustomEvent(QUALITY_EVENT, { detail: { tier: next } }));
}

const percentile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;

/**
 * Watches frame pacing and demotes the page when it cannot hold its budget.
 * Returns a stop function. Cheap by design: one rAF callback that stores a
 * number, with the sort only on window boundaries.
 */
export function watchFrameHealth() {
  if (typeof window.requestAnimationFrame !== 'function') return () => {};
  if (isTierPinned()) return () => {};

  let frames = [];
  let last = performance.now();
  let badWindows = 0;
  let windowsSampled = 0;
  let running = true;
  let handle = 0;
  // Startup is not representative: font load, first paint and image decode all
  // land in the first moments, and demoting on those would punish every visit.
  const settleUntil = last + 2000;

  const stop = () => {
    running = false;
    cancelAnimationFrame(handle);
    handle = 0;
  };

  const step = (now) => {
    if (!running || document.hidden) {
      handle = 0;
      return;
    }
    const delta = now - last;
    last = now;
    if (delta > 0 && delta <= 250) {
      frames.push(delta);
    }

    if (frames.length >= WINDOW_FRAMES) {
      const sorted = [...frames].sort((a, b) => a - b);
      frames = [];
      if (now >= settleUntil) {
        windowsSampled += 1;
        const p75 = percentile(sorted, 0.75);
        const budget = currentTier() === 'high' ? MEDIUM_AT_MS : LOW_AT_MS;
        if (p75 <= budget) {
          badWindows = 0;
        } else {
          badWindows += 1;
          if (badWindows >= WINDOWS_BEFORE_DEMOTION) {
            badWindows = 0;
            if (currentTier() === 'high') setTier('medium', `p75 ${Math.round(p75)}ms`);
            else if (currentTier() === 'medium') {
              setTier('low', `p75 ${Math.round(p75)}ms`);
              stop();
              return;
            }
          }
        }

        if (windowsSampled >= MAX_WINDOWS || currentTier() === 'low') {
          stop();
          return;
        }
      }
    }

    if (running) handle = requestAnimationFrame(step);
  };

  handle = requestAnimationFrame(step);

  const onVisibility = () => {
    frames = [];
    last = performance.now();
    if (!document.hidden && running && !handle) {
      handle = requestAnimationFrame(step);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    stop();
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

/** Calls back whenever the tier changes, with the new tier. */
export function onTierChange(callback) {
  const handler = (event) => callback(event.detail.tier);
  window.addEventListener(QUALITY_EVENT, handler);
  return () => window.removeEventListener(QUALITY_EVENT, handler);
}
