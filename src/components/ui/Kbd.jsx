import { Children, Fragment, useEffect, useState } from 'react';

const heldKeys = new Set();
const subscribers = new Set();
let listening = false;

function notifySubscribers() {
  for (const notify of subscribers) notify();
}

function onKeyDown(event) {
  if (!event.key) return;
  const key = event.key.toLowerCase();
  if (heldKeys.has(key)) return;
  heldKeys.add(key);
  notifySubscribers();
}

function onKeyUp(event) {
  if (!event.key) return;
  const key = event.key.toLowerCase();
  if (!heldKeys.delete(key)) return;
  notifySubscribers();
}

function onClear() {
  if (heldKeys.size === 0) return;
  heldKeys.clear();
  notifySubscribers();
}

function onVisibilityChange() {
  if (document.hidden) onClear();
}

function attachGlobalListeners() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onClear);
  document.addEventListener('visibilitychange', onVisibilityChange);
}

function detachGlobalListeners() {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onClear);
  document.removeEventListener('visibilitychange', onVisibilityChange);
}

function subscribeKeyState(targets, onChange) {
  const check = () => {
    const isPressed = targets.some((key) => heldKeys.has(key));
    onChange(isPressed);
  };

  subscribers.add(check);
  if (subscribers.size === 1) attachGlobalListeners();
  check();

  return () => {
    subscribers.delete(check);
    if (subscribers.size === 0) {
      heldKeys.clear();
      detachGlobalListeners();
    }
  };
}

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
    return subscribeKeyState(targets, setHeld);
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
