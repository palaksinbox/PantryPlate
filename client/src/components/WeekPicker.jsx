import { addDays, shortDate } from '../week.js';
import { Button } from './Button.jsx';

export function WeekPicker({ week, onChange }) {
  return (
    <div className="row">
      <Button variant="quiet" onClick={() => onChange(addDays(week, -7))}>← Previous week</Button>
      <strong>{shortDate(week)} to {shortDate(addDays(week, 6))}</strong>
      <Button variant="quiet" onClick={() => onChange(addDays(week, 7))}>Next week →</Button>
    </div>
  );
}
