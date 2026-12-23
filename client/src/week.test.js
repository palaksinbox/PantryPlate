import { expect, it } from 'vitest';
import { addDays, dayIndex, mondayOf, today } from './week.js';

it('uses the date in India, where the day starts before UTC', () => {
  expect(today(new Date('2026-12-22T19:00:00Z'))).toBe('2026-12-23');
});

it('finds the Monday of a week, also across a new year', () => {
  expect(mondayOf('2026-12-21')).toBe('2026-12-21');
  expect(mondayOf('2026-12-27')).toBe('2026-12-21');
  expect(mondayOf('2027-01-01')).toBe('2026-12-28');
  expect(dayIndex('2026-12-27')).toBe(6);
  expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
});
