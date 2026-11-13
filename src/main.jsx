import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { attachCursorLight } from './cursor-light.js';
import { attachCustomCursor } from './custom-cursor.js';
import { currentTier, onTierChange, watchFrameHealth } from './quality.js';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/ui.css';
import './styles/responsive.css';
import './styles/quality.css';

// Pointer decoration is the first thing to go on a device that cannot afford
// it: the light rewrites a gradient on every frame the pointer moves, and the
// ring blends against the page. Neither carries content, so the tier decides
// whether they exist at all rather than making them cheaper.
const pointerEffects = [];

function startPointerEffects() {
  if (pointerEffects.length || currentTier() === 'low') return;
  pointerEffects.push(attachCursorLight(), attachCustomCursor());
}

function stopPointerEffects() {
  while (pointerEffects.length) {
    const detach = pointerEffects.pop();
    try {
      detach();
    } catch {
      /* teardown is best-effort; a half-removed ring must not break the page */
    }
  }
}

startPointerEffects();
onTierChange((tier) => {
  if (tier === 'low') stopPointerEffects();
  else startPointerEffects();
});
watchFrameHealth();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
