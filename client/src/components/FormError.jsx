export function FormError({ message }) {
  if (!message) return null;
  return (
    <p className="form-error" role="alert">
      <span aria-hidden="true">!</span> {message}
    </p>
  );
}
