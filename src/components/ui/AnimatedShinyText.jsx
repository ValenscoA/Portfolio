/**
 * Magic UI-style monochrome specular sweep for short status labels.
 * Pure CSS animation; turns off automatically on low tier and reduced motion.
 */
export default function AnimatedShinyText({ children, className = '' }) {
  return (
    <span className={`ui-shiny-text ${className}`.trim()}>
      {children}
    </span>
  );
}
