import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { watchFrameHealth } from './quality.js';
import { attachWireGrid } from './wire-grid.js';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/ui.css';
import './styles/motion.css';
import './styles/responsive.css';
import './styles/quality.css';

watchFrameHealth();
attachWireGrid();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
