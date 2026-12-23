import { useId } from 'react';

export function SelectField({ label, children, ...props }) {
  const id = useId();
  return (
    <div className="pantry-control">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...props}>{children}</select>
    </div>
  );
}
