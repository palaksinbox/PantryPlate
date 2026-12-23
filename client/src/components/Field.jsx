import { useId } from 'react';

export function Field({ label, hint, error, ...inputProps }) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? noteId : undefined}
        {...inputProps}
      />
      {/* Always takes up one line, so the form does not jump when an error appears. */}
      <p id={noteId} className={error ? 'field-note field-note-error' : 'field-note'}>
        {error || hint}
      </p>
    </div>
  );
}
