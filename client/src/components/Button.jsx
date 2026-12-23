export function Button({ variant = 'primary', busy = false, busyLabel, children, ...props }) {
  return (
    <button type="button" className={`button button-${variant}`} disabled={busy} {...props}>
      {busy ? busyLabel : children}
    </button>
  );
}
