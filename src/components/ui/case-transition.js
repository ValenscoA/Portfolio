import { flushSync } from 'react-dom';
import { currentTier } from '../../quality.js';
import { prefersReducedMotion } from './motion-prefs.js';

function isVisible(element) {
  const rect = element?.getBoundingClientRect();
  return rect && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
}

// Only name the two matching snapshots during a card ↔ dialog transition.
// Palette launches, filtered-out cards and offscreen destinations use the dialog fade.
export function transitionCase(id, opening, update) {
  const root = document.documentElement;
  if (!document.startViewTransition || prefersReducedMotion() || currentTier() === 'low' ||
      root.dataset.caseTransition || root.classList.contains('is-theme-switching')) {
    update();
    return;
  }

  const card = document.getElementById(`project-${id}`)?.querySelector('.preview-stage');
  const dialogPreview = () => document.querySelector('dialog[open] .dialog-media .preview-stage');
  const source = opening ? card : dialogPreview();
  if (!isVisible(card) || !isVisible(source)) {
    update();
    return;
  }

  root.dataset.caseTransition = opening ? 'open' : 'close';
  source.style.viewTransitionName = 'case-preview';
  let target;
  const transition = document.startViewTransition(() => {
    source.style.viewTransitionName = '';
    flushSync(update);
    target = opening ? dialogPreview() : card;
    if (target) target.style.viewTransitionName = 'case-preview';
  });
  transition.finished.finally(() => {
    if (target) target.style.viewTransitionName = '';
    delete root.dataset.caseTransition;
  });
}
