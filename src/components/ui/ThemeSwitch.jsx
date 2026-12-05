export default function ThemeSwitch({
  theme,
  onToggle,
  id = 'theme-toggle',
  className = '',
}) {
  const isDark = theme === 'dark';

  return (
    <button
      id={id || undefined}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark theme"
      className={`theme-switch theme-switch--hardware ${isDark ? 'is-dark' : 'is-light'} ${className}`.trim()}
      onClick={onToggle}
    >
      <span className="theme-switch-hw-labels" aria-hidden="true">
        <span>I</span>
        <span>O</span>
      </span>
      <span className="theme-switch-hw-thumb" aria-hidden="true">
        <span className="theme-switch-hw-grips" />
        <span className="theme-switch-hw-led" />
      </span>
      <span className="sr-only">Dark theme</span>
    </button>
  );
}
