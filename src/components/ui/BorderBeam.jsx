/**
 * Magic UI-style monochrome specular rim beam.
 * Drawn inside a 1px masked border ring with a GPU-composited rotation so
 * it never triggers layout or paint outside its layer.
 */
export default function BorderBeam({ variant = 'card', hoverOnly = false, className = '' }) {
  return (
    <span
      className={`ui-border-beam ui-border-beam--${variant}${hoverOnly ? ' is-hover-only' : ''} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
