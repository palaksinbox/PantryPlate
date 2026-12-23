import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api/client.js';
import { LoadState } from './components/LoadState.jsx';
import { useAuth } from './features/auth/auth-context.js';
import { useLoad } from './hooks/useLoad.js';
import { dayIndex, mondayOf, shortDate, SLOTS, today } from './week.js';

export default function HomePage() {
  const { user } = useAuth();
  const date = today();
  const load = useCallback(async () => {
    const week = mondayOf(date);
    const [{ plan }, { entries }, { list }] = await Promise.all([
      api(`/meal-plans/${week}`),
      api('/pantry'),
      api(`/shopping-lists/${week}`),
    ]);
    return {
      meals: plan.meals
        .filter((meal) => meal.day === dayIndex(date))
        .sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot)),
      useSoon: entries.filter((entry) => entry.expiryStatus === 'expiring-soon'),
      toBuy: list?.items.filter((item) => !item.purchased) ?? [],
    };
  }, [date]);
  const { data, error, reload } = useLoad(load);

  return (
    <main className="content">
      <h1>Hello, {user.name}</h1>
      {!data ? (
        <LoadState error={error} onRetry={reload} label="your day" />
      ) : (
        <div className="cards">
          <section className="card">
            <h2>Eating today</h2>
            {data.meals.length === 0 && <p className="muted">Nothing is planned for today.</p>}
            <ul>
              {data.meals.map((meal) => (
                <li key={meal.slot}>
                  {meal.recipeName} ({meal.slot}){meal.cooked && ', cooked'}
                </li>
              ))}
            </ul>
            <Link to="/planner">Open the planner</Link>
          </section>
          <section className="card">
            <h2>Use soon</h2>
            {data.useSoon.length === 0 && <p className="muted">Nothing expires in the next 3 days.</p>}
            <ul>
              {data.useSoon.map((entry) => (
                <li key={entry.id}>
                  {entry.name}, {entry.quantity} {entry.unit}, by {shortDate(entry.expiryDate)}
                </li>
              ))}
            </ul>
            <Link to="/recipes">Find a recipe</Link>
          </section>
          <section className="card">
            <h2>To buy</h2>
            <p className="muted">
              {data.toBuy.length === 0 ? 'Nothing on this week’s list.' : `${data.toBuy.length} on this week’s list.`}
            </p>
            <Link to="/shopping">Open the shopping list</Link>
          </section>
        </div>
      )}
    </main>
  );
}
