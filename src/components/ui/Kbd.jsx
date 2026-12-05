import { Children, Fragment, useEffect, useState } from 'react';

/**
 * Raised tactile keycap (ported from VantaUI Core Kbd).
 * Depresses smoothly when `listenKey` is held anywhere on the page or when `pressed` is true.
 */
export function Kbd({
  listenKey,
  pressed: pressedProp,
  size = 'default',
  className = '',
  ...props
}) {
  const [held, setHeld] = useState(false);

  const listenSignature = Array.isArray(listenKey)
    ? listenKey.map((k) => String(k).toLowerCase()).join('\0')
    : typeof listenKey === 'string'
      ? listenKey.toLowerCase()
      : '';

  useEffect(() => {
    if (!listenSignature || pressedProp !== undefined) {
      setHeld(false);
      return undefined;
    }

    const targets = listenSignature.split('\0');
    const matches = (event) => targets.includes(event.key.toLowerCase());

    const handleDown = (event) => {
      if (matches(event)) setHeld(true);
    };
    const handleUp = (event) => {
      if (matches(event)) setHeld(false);
    };
    const release = () => setHeld(false);
    const handleVisibility = () => {
      if (document.hidden) setHeld(false);
    };

    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [listenSignature, pressedProp]);

  const pressed = pressedProp ?? held;

  return (
    <kbd
      data-slot="kbd"
      data-size={size}
      data-pressed={pressed || undefined}
      className={className ? `ui-kbd ${className}` : 'ui-kbd'}
      {...props}
    />
  );
}

/**
 * Groups keycaps together with an optional separator (defaults to none).
 */
export function KbdGroup({ separator = null, className = '', children, ...props }) {
  const items = Children.toArray(children);

  return (
    <span
      data-slot="kbd-group"
      className={className ? `ui-kbd-group ${className}` : 'ui-kbd-group'}
      {...props}
    >
      {items.map((child, index) => (
        <Fragment key={index}>
          {index > 0 && separator !== null ? (
            <span className="ui-kbd-sep" aria-hidden="true">
              {separator}
            </span>
          ) : null}
          {child}
        </Fragment>
      ))}
    </span>
  );
}
