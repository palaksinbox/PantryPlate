import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { FormError } from '../../components/FormError.jsx';
import { LoadState } from '../../components/LoadState.jsx';
import { SelectField } from '../../components/SelectField.jsx';
import { WeekPicker } from '../../components/WeekPicker.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { addDays, dayIndex, DAYS, mondayOf, shortDate, SLOTS, today } from '../../week.js';

export default function PlannerPage() {
  const now = today();
  const [week, setWeek] = useState(() => mondayOf(now));
  const [form, setForm] = useState({ day: dayIndex(now), slot: 'dinner', recipeId: '', servings: '2' });
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const recipeSelect = useRef(null);

  const load = useCallback(async () => {
    const [{ plan }, { recipes }] = await Promise.all([api(`/meal-plans/${week}`), api('/recipes')]);
    return { plan, recipes };
  }, [week]);
  const { data, error, reload, setData } = useLoad(load);

  async function change(day, slot, options, action = '') {
    setBusy(true);
    setActionError('');
    try {
      const { plan } = await api(`/meal-plans/${week}/meals/${day}/${slot}${action}`, options);
      setData({ ...data, plan });
    } catch (err) {
      setActionError(err.message);
      window.scrollTo({ top: 0 });
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const body = { recipeId: form.recipeId, servings: Number(form.servings) };
    change(form.day, form.slot, { method: 'PUT', body });
  }

  function chooseSlot(day, slot) {
    setForm({ ...form, day, slot });
    recipeSelect.current?.querySelector('select')?.focus();
  }

  return (
    <main className="content">
      <div className="page-head">
        <h1>Week planner</h1>
        <WeekPicker
          week={week}
          onChange={(next) => {
            setActionError('');
            setWeek(next);
          }}
        />
      </div>
      <FormError message={actionError} />
      {!data ? (
        <LoadState error={error} onRetry={reload} label="your week" />
      ) : (
        <>
          <form className="panel pantry-form" onSubmit={handleSubmit}>
            <SelectField label="Day" value={form.day} onChange={(event) => setForm({ ...form, day: Number(event.target.value) })}>
              {DAYS.map((name, index) => <option key={name} value={index}>{name}</option>)}
            </SelectField>
            <SelectField label="Meal" value={form.slot} onChange={(event) => setForm({ ...form, slot: event.target.value })}>
              {SLOTS.map((slot) => <option key={slot} value={slot}>{slot[0].toUpperCase() + slot.slice(1)}</option>)}
            </SelectField>
            <div ref={recipeSelect}>
              <SelectField label="Recipe" required value={form.recipeId} onChange={(event) => setForm({ ...form, recipeId: event.target.value })}>
                <option value="">Choose…</option>
                {data.recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>
                    {recipe.name} (have {recipe.match.available} of {recipe.match.total})
                  </option>
                ))}
              </SelectField>
            </div>
            <Field
              label="Servings"
              type="number"
              min="1"
              max="20"
              required
              value={form.servings}
              onChange={(event) => setForm({ ...form, servings: event.target.value })}
            />
            <div className="pantry-form-actions">
              <Button type="submit" busy={busy} busyLabel="Saving…">Add to plan</Button>
              <Link to="/shopping">Go to the shopping list</Link>
            </div>
          </form>
          <ul className="days">
            {DAYS.map((name, day) => {
              const date = addDays(week, day);
              return (
                <li key={name} className={date === now ? 'day day-today' : 'day'}>
                  <h2>{name}, {shortDate(date)}{date === now && ' (today)'}</h2>
                  <div className="slots">
                    {SLOTS.map((slot) => {
                      const meal = data.plan.meals.find((item) => item.day === day && item.slot === slot);
                      return (
                        <div key={slot} className={meal?.cooked ? 'slot slot-cooked' : 'slot'}>
                          <h3>{slot}</h3>
                          {!meal && (
                            <Button variant="quiet" aria-label={`Add ${name} ${slot}`} onClick={() => chooseSlot(day, slot)}>+ Add</Button>
                          )}
                          {meal && <strong>{meal.recipeName}</strong>}
                          {meal && <span className="muted">Serves {meal.servings}</span>}
                          {meal?.cooked && <span className="badge">✓ Cooked</span>}
                          {meal && !meal.cooked && (
                            <>
                              <Button variant="quiet" disabled={busy} aria-label={`Mark ${meal.recipeName} as cooked, ${name} ${slot}`} onClick={() => change(day, slot, { method: 'POST' }, '/cook')}>
                                Mark as cooked
                              </Button>
                              <Button variant="quiet" disabled={busy} aria-label={`Remove ${meal.recipeName}, ${name} ${slot}`} onClick={() => change(day, slot, { method: 'DELETE' })}>
                                Remove
                              </Button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
