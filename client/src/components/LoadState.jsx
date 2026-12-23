import { Button } from './Button.jsx';
import { FormError } from './FormError.jsx';

/** What to show before data arrives: a loading line, or the error with a way to retry. */
export function LoadState({ error, onRetry, label }) {
  if (!error) return <p role="status">Loading {label}…</p>;
  return (
    <div className="stack">
      <FormError message={error} />
      <div>
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </div>
  );
}
