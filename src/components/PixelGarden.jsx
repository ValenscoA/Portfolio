import { useState } from 'react';
import '../styles/pixel-garden.css';

// Each flower joins the same one-pixel stem at the centre of a 15 × 22 tile.
const flowers = [
  {
    name: 'bud',
    top: 7,
    petals: 'M7 4h1v1h1v1h1v3H9v1H6V9H5V6h1V5h1z',
    centre: 'M6 6h1v2H6z',
  },
  {
    name: 'tulip',
    top: 3,
    petals: 'M3 3h1v1h1v1h1V4h1V3h1v1h1v1h1V4h1V3h1v5h-1v1h-1v1H5V9H4V8H3z',
    centre: 'M5 6h1v2H5zM6 8h1v1H6z',
  },
  {
    name: 'daisy',
    top: 1,
    petals: 'M6 1h3v2h2V2h1v3h1v3h-2v2H9v1H6v-1H4V8H2V5h1V2h1v1h2z',
    centre: 'M6 5h3v3H6z',
  },
  {
    name: 'star',
    top: 0,
    petals: 'M7 1h1v2h1v1h1v1h2v1h2v1h-2v1h-2v1H9v1H8v2H7v-2H6V9H5V8H3V7H1V6h2V5h2V4h1V3h1z',
    centre: 'M7 5h1v1h1v1H8v1H7V7H6V6h1z',
  },
  {
    name: 'heart',
    top: 2,
    petals: 'M3 3h3v1h1v1h1V4h1V3h3v1h1v3h-1v1h-1v1h-1v1H9v1H8v1H7v-1H6v-1H5V9H4V8H3V7H2V4h1z',
    centre: 'M4 5h2v1H4z',
  },
];

function Plot({ index, initial }) {
  const [stage, setStage] = useState(initial);
  const flower = flowers[stage];
  return (
    <button
      className="pixel-plot"
      type="button"
      aria-label={`Plot ${index + 1}: ${flower.name}. Grow another bloom`}
      onClick={() => setStage((current) => (current + 1) % flowers.length)}
    >
      <svg viewBox="0 0 15 22" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="var(--heat-2)" d="M2 20h11v1H2zM1 19h1v1H1zM12 18h1v1h-1z" />
        <g key={stage} className="pixel-bloom">
          <path fill="var(--ink)" d={`M7 ${flower.top + 9}V20h1V${flower.top + 9}z`} />
          <path fill="var(--ink)" d="M3 15h2v1h1v1h1v1H5v-1H4v-1H3zM8 16h1v-1h1v-1h2v1h-1v1h-1v1H8z" />
          <g transform={`translate(0 ${flower.top})`}>
            <path fill="var(--cobalt)" d={flower.petals} />
            <path fill="var(--surface)" d={flower.centre} />
          </g>
        </g>
      </svg>
    </button>
  );
}

export default function PixelGarden({ onBack }) {
  return (
    <div className="pixel-garden">
      <div className="pixel-bed" role="group" aria-label="Choose a plant to change its bloom">
        {[0, 1, 3, 2, 4].map((initial, index) => (
          <Plot key={initial} index={index} initial={initial} />
        ))}
      </div>
      <div className="pixel-tools">
        <span>Choose a plant to change its bloom.</span>
        <button type="button" onClick={onBack}>Back to search</button>
      </div>
    </div>
  );
}
