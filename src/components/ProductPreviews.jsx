import carbonPanel from '../assets/carbon-panel.webp';
import koveCollapsed from '../assets/kove-collapsed.webp';
import kovePlayback from '../assets/kove-playback.svg';
import koveUsage from '../assets/kove-usage.webp';
import './ProductPreviews.css';

// Cropped from ValenscoA/dsh-carbon's docs/panel.png: overview, totals and token mix.
export function CarbonPreview() {
  return (
    <img
      className="carbon-panel"
      src={carbonPanel}
      width="1056"
      height="660"
      decoding="async"
      alt="Carbon estimates 2.15 kg CO₂e, with a plausible range of 1.07–6.44 kg, and compares token share with emissions."
    />
  );
}

// The collapsed and usage frames are from ValenscoA/Kove's docs. Illustrate an
// earlier reading over the sample data, then reveal the actual usage screenshot.
function PreviousReading() {
  return (
    <svg className="kove-reading" viewBox="0 0 840 356" fill="#aaa" fontSize="20" fontWeight="600">
      <path fill="#000" d="M608 58h206v38H608zM24 140h790v108H24zM24 301h787v33H24z" />
      <text x="804" y="84" textAnchor="end">43.65 credits left</text>
      <g fill="white" fontSize="44">
        <text x="36" y="184">20.0%</text>
        <text x="444" y="184">31.6%</text>
      </g>
      <g fill="#666">
        <text x="36" y="214">2.80 / 14 credits</text>
        <text x="444" y="214">11.05 / 35 credits</text>
        <text x="36" y="328">1,248 requests · 98.2% success</text>
        <text x="804" y="328" textAnchor="end">updated 10:15 PM</text>
      </g>
      <g strokeWidth="6" strokeLinecap="round">
        <path stroke="#222" d="M39 237h354M447 237h354" />
        <path stroke="white" d="M39 237h71M447 237h112" />
      </g>
    </svg>
  );
}

export function KovePreview() {
  return (
    <div
      className="kove-desktop"
      role="img"
      aria-label="Kove expands from the Mac notch to show music playback controls and updated session and weekly Command Code usage."
    >
      <div className="kove-menu" aria-hidden="true">
        <span>Finder</span>
        <span>10:16</span>
      </div>
      <div className="kove-island" aria-hidden="true">
        <img className="kove-collapsed" src={koveCollapsed} alt="" />
        <img className="kove-playback" src={kovePlayback} alt="" />
        <div className="kove-usage">
          <img src={koveUsage} alt="" />
          <PreviousReading />
        </div>
      </div>
    </div>
  );
}
