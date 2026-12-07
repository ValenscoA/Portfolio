import { brandGlyphs } from './brand-glyphs.jsx';

function renderTechGlyph(key) {
  if (brandGlyphs[key]) return brandGlyphs[key];

  switch (key) {
    case 'javascript':
      return (
        <>
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#F7DF1E" />
          <path
            d="M11 11.5v5.3c0 1.3-.7 2-1.9 2-.8 0-1.4-.4-1.8-1l1.2-.8c.2.4.5.6.8.6.4 0 .6-.2.6-.9v-5.2H11Zm3.1 4.9c.4.6 1 .9 1.8.9.7 0 1.1-.3 1.1-.7 0-.5-.4-.7-1.2-1l-.5-.2c-1.2-.5-1.9-1.1-1.9-2.3 0-1.2.9-2 2.3-2 1 0 1.7.4 2.2 1.2l-1.2.7c-.3-.4-.6-.6-1-.6s-.8.2-.8.6c0 .4.3.6 1 .9l.5.2c1.4.6 2.1 1.2 2.1 2.4 0 1.4-1.1 2.1-2.6 2.1-1.4 0-2.3-.6-2.8-1.5l1-.7Z"
            fill="#0A0A0A"
          />
        </>
      );

    case 'node.js':
      return (
        <>
          <path
            d="M12 2.2 20.5 7.1v9.8L12 21.8 3.5 16.9V7.1L12 2.2Z"
            fill="#5FA04E"
          />
          <path
            d="M12 7.2c2.5 0 4.2 1.2 4.2 3.1h-1.8c0-.9-.9-1.5-2.4-1.5-1.4 0-2.2.5-2.2 1.3 0 .8.6 1.1 2.4 1.4 2.4.4 4.1 1 4.1 3 0 1.9-1.6 3.1-4.3 3.1-2.6 0-4.3-1.1-4.4-3.1h1.8c.1 1 1 1.5 2.6 1.5 1.5 0 2.4-.5 2.4-1.3 0-.8-.6-1.1-2.5-1.5-2.3-.4-3.9-1-3.9-2.9 0-1.9 1.6-3.1 4-3.1Z"
            fill="#FFFFFF"
          />
        </>
      );

    case 'npm':
      return (
        <>
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#CB3837" />
          <path d="M6 6h12v12h-3V9h-3v9H6V6Z" fill="#FFFFFF" />
        </>
      );

    case 'cli':
      return (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2.5" y="4" width="19" height="16" rx="3" />
          <path d="m7 9.5 3 2.5-3 2.5M12.5 14.5H17" />
        </g>
      );

    case 'swift':
      return (
        <>
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#F05138" />
          <path
            d="M17.3 14.7c.4-1.9-.2-4.2-1.8-6 .9 1.6.9 3.4-.2 4.7-1.6-1.3-3.7-3.2-5.7-5.3.9 1.6 2.1 3.3 3.5 4.7-1.6-.9-3.6-2.4-5.2-4 1.3 2 3.1 4.1 5.2 5.7-1.7.6-3.7.3-5.6-.7 1.7 1.8 4.4 2.7 7.1 2.2.8-.1 1.6-.4 2.3-.8.6.4 1.2.8 1.8 1.2-.2-.9-.7-1.4-1.4-1.7Z"
            fill="#FFFFFF"
          />
        </>
      );

    case 'swiftui':
      return (
        <>
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#0A84FF" />
          <path
            d="M16.8 14.4c.3-1.7-.3-3.7-1.7-5.3.8 1.4.8 3-.2 4.2-1.4-1.2-3.3-2.9-5.1-4.7.8 1.4 1.9 2.9 3.1 4.2-1.4-.8-3.2-2.1-4.6-3.6 1.1 1.8 2.8 3.6 4.6 5-1.5.5-3.3.3-5-.6 1.5 1.6 3.9 2.4 6.3 2 .7-.1 1.4-.3 2-.7.5.3 1.1.7 1.6 1-.2-.8-.5-1.2-1-1.5Z"
            fill="#FFFFFF"
          />
        </>
      );

    case 'appkit':
      return (
        <g
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2.5" y="4" width="19" height="16" rx="3" />
          <path d="M2.5 9h19" />
          <circle cx="6.2" cy="6.6" r="0.8" fill="#38BDF8" stroke="none" />
          <circle cx="9" cy="6.6" r="0.8" fill="#38BDF8" stroke="none" />
        </g>
      );

    case 'macos':
      return (
        <path
          d="M9 9V6.5a2.5 2.5 0 1 0-2.5 2.5H9Zm0 0h6m-6 0v6m6-6V6.5a2.5 2.5 0 1 1 2.5 2.5H15Zm0 6V17.5a2.5 2.5 0 1 0 2.5-2.5H15Zm0 0H9m0 0v2.5A2.5 2.5 0 1 1 6.5 15H9Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );

    case 'tauri':
      return (
        <g fill="none" strokeWidth="2.1" strokeLinecap="round">
          <path d="M13.8 5.2A6.2 6.2 0 0 1 18.8 14" stroke="#24C8DB" />
          <circle cx="15" cy="9" r="2" fill="#24C8DB" stroke="none" />
          <path d="M10.2 18.8A6.2 6.2 0 0 1 5.2 10" stroke="#FFC131" />
          <circle cx="9" cy="15" r="2" fill="#FFC131" stroke="none" />
        </g>
      );

    case 'rust':
      return (
        <g fill="none" stroke="#EA7647" strokeWidth="1.8" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5.5" />
          <circle cx="12" cy="12" r="2" fill="#EA7647" stroke="none" />
          <path
            d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"
            strokeLinecap="round"
          />
        </g>
      );

    case 'react':
      return (
        <g fill="none" stroke="#61DAFB" strokeWidth="1.6">
          <circle cx="12" cy="12" r="2.1" fill="#61DAFB" stroke="none" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.9" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.9" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.9" transform="rotate(120 12 12)" />
        </g>
      );

    case 'sqlite':
      return (
        <g fill="none" stroke="#3898EC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="6.2" rx="7" ry="2.7" />
          <path d="M5 6.2v11.6c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.2" />
          <path d="M5 12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7" />
        </g>
      );

    case 'vue':
      return (
        <>
          <path d="M2.5 4.5H7L12 13.1 17 4.5h4.5L12 21 2.5 4.5Z" fill="#42B883" />
          <path d="M7 4.5h3.5L12 7.2l1.5-2.7H17l-5 8.6L7 4.5Z" fill="#35495E" />
        </>
      );

    case 'express':
      return (
        <text
          x="12"
          y="16.2"
          textAnchor="middle"
          fill="currentColor"
          fontSize="13.5"
          fontWeight="600"
          fontFamily="var(--font-mono)"
          letterSpacing="-0.8"
        >
          ex
        </text>
      );

    case 'docker':
      return (
        <>
          <path
            d="M4.5 11.5h2.4v2.1H4.5v-2.1Zm3 0h2.4v2.1H7.5v-2.1Zm3 0h2.4v2.1h-2.4v-2.1Zm3 0h2.4v2.1h-2.4v-2.1Zm-6-2.7h2.4v2.1H7.5V8.8Zm3 0h2.4v2.1h-2.4V8.8Zm3 0h2.4v2.1h-2.4V8.8Zm-3-2.7h2.4v2.1h-2.4V6.1Z"
            fill="#2496ED"
          />
          <path
            d="M21.2 12.6c-.6-.4-1.8-.5-2.7-.2-.2-1-.9-1.8-1.9-2.4l-.4-.3-.3.4c-.5.7-.6 1.8-.2 2.6-.4.2-1 .4-1.8.4H2.6l-.1.6c-.2 1.8.3 3.7 1.4 5 1.1 1.4 2.8 2.1 5.1 2.1 4.7 0 8.4-2.1 10.2-6 .7 0 2.1 0 2.8-1.4l.2-.4-.4-.4Z"
            fill="#2496ED"
          />
        </>
      );

    default:
      return (
        <path
          d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
  }
}

function normalizeTechKey(name) {
  const lower = String(name ?? '').trim().toLowerCase();
  if (lower.startsWith('typescript') || lower === 'ts') return 'typescript';
  if (lower.startsWith('tauri')) return 'tauri';
  if (lower.startsWith('react')) return 'react';
  if (lower.startsWith('vue')) return 'vue';
  if (lower.startsWith('express')) return 'express';
  if (lower.startsWith('node')) return 'node.js';
  if (lower.startsWith('raspberry')) return 'raspberry pi';
  return lower;
}

/**
 * Compact technology emblem: brand mark when one exists, generic glyph otherwise.
 * Projects use the 13px default; skill tags opt up via `size`.
 */
export default function TechIcon({ name, size }) {
  const key = normalizeTechKey(name);
  return (
    <svg
      className="tech-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={size ? { width: size, height: size } : undefined}
    >
      {renderTechGlyph(key)}
    </svg>
  );
}
