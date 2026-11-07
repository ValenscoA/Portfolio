export default function Toast({ message, visible }) {
  return (
    <div className={`toast${visible ? ' is-on' : ''}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
