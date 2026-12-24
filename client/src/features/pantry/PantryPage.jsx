import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { FormError } from '../../components/FormError.jsx';
import { SelectField } from '../../components/SelectField.jsx';
import {
  addPantryEntry,
  deletePantryEntry,
  editPantryEntry,
  getIngredients,
  getPantryEntries,
} from './pantry-api.js';
import { IngredientForm } from './IngredientForm.jsx';

const unitsFor = (unit) => (unit === 'g' ? ['g', 'kg'] : unit === 'ml' ? ['ml', 'l'] : ['piece']);
const STATUS_LABELS = {
  expired: 'Expired',
  'expiring-soon': 'Expiring soon',
  fine: 'Fine',
};

export default function PantryPage() {
  const [ingredients, setIngredients] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [ingredientKey, setIngredientKey] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const formPanel= useRef(null);

  const selectedIngredient = ingredients.find((ingredient) => ingredient.key === ingredientKey);
  const availableUnits = selectedIngredient ? unitsFor(selectedIngredient.unit) : [];

  useEffect(() => {
    let ignore = false;
    Promise.all([getIngredients(), getPantryEntries()]).then(
      ([catalog, pantry]) => {
        if (ignore) return;
        setIngredients(catalog.ingredients);
        setEntries(pantry.entries);
        setIngredientKey((current) => current || catalog.ingredients[0]?.key || '');
        setLoading(false);
      },
      (err) => {
        if (ignore) return;
        setError(err.message);
        setLoading(false);
      },
    );
    return () => {
      ignore = true;
    };
  }, [reload]);

  function resetForm() {
    setEditingId(null);
    setQuantity('');
    setExpiryDate('');
    setUnit(selectedIngredient ? unitsFor(selectedIngredient.unit)[0] : '');
  }

  function retryLoad() {
    setError('');
    setLoading(true);
    setReload((value) => value + 1);
  }

  function startEditing(entry) {
    setEditingId(entry.id);
    setIngredientKey(entry.ingredientKey);
    setQuantity(String(entry.quantity));
    setUnit(entry.unit);
    setExpiryDate(entry.expiryDate ?? '');
    setError('');
        // The form is at the top of the page. Without this, Edit seems to do nothing in a long list.
    formPanel.current.scrollIntoView?.({ block: 'start' });
    formPanel.current.querySelector('input[type="number"]').focus({ preventScroll: true });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const changes = { quantity: Number(quantity), unit: unit || availableUnits[0], expiryDate: expiryDate || null };
    try {
      if (editingId) {
        await editPantryEntry(editingId, changes);
      } else {
        await addPantryEntry({ ...changes, ingredientKey });
      }
      resetForm();
      setReload((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleIngredientAdded(ingredient) {
    setIngredients((current) => [...current, ingredient].sort((a, b) => a.name.localeCompare(b.name)));
    if (editingId) return;
    setIngredientKey(ingredient.key);
    setUnit(ingredient.unit);
  }

  async function handleDelete(entry) {
    setBusy(true);
    setError('');
    try {
      await deletePantryEntry(entry.id);
      setEntries((current) => current.filter((item) => item.id !== entry.id));
      if (editingId === entry.id) resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="content"><p role="status">Loading your pantry…</p></main>;
  if (error && ingredients.length === 0) {
    return (
      <main className="content">
        <FormError message={error} />
        <Button onClick={retryLoad}>Try again</Button>
      </main>
    );
  }

  return (
    <main className="content pantry-page">
      <h1>Your pantry</h1>
      <FormError message={error} />
      <section ref={formPanel} className="pantry-form-panel" aria-labelledby="pantry-form-title">
        <h2 id="pantry-form-title">{editingId ? 'Edit pantry item' : 'Add to your pantry'}</h2>
        <form className="pantry-form" onSubmit={handleSubmit}>
          {!editingId && (
            <SelectField label="Ingredient"
                value={ingredientKey}
                onChange={(event) => {
                  const key = event.target.value;
                  const choice = ingredients.find((item) => item.key === key);
                  setIngredientKey(key);
                  setUnit(choice ? unitsFor(choice.unit)[0] : '');
                }}
                required
              >
                {ingredients.map((ingredient) => (
                  <option key={ingredient.key} value={ingredient.key}>{ingredient.name}</option>
                ))}
              </SelectField>
          )}
          <Field
            label={`Quantity${selectedIngredient ? ` (${selectedIngredient.unit})` : ''}`}
            type="number"
            min="0"
            step="any"
            required
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <SelectField label="Input unit" value={unit || availableUnits[0] || ''} onChange={(event) => setUnit(event.target.value)} required>
              {availableUnits.map((option) => <option key={option} value={option}>{option}</option>)}
            </SelectField>
          <Field
            label="Expiry date"
            type="date"
            value={expiryDate}
            onChange={(event) => setExpiryDate(event.target.value)}
          />
          <div className="pantry-form-actions">
            <Button type="submit" busy={busy} busyLabel="Saving…">
              {editingId ? 'Save changes' : 'Add item'}
            </Button>
            {editingId && <Button variant="quiet" onClick={resetForm}>Cancel</Button>}
          </div>
        </form>
      </section>
      <IngredientForm onAdded={handleIngredientAdded} />

      <section aria-labelledby="pantry-items-title">
        <h2 id="pantry-items-title">Pantry items</h2>
        {entries.length === 0 ? (
          <div className="empty-state">
            <h2>Your pantry is empty</h2>
            <p>Add an item above to start keeping track of what you have.</p>
          </div>
        ) : (
          <ul className="pantry-list">
            {entries.map((entry) => {
              const ingredient = ingredients.find((item) => item.key === entry.ingredientKey);
              return (
                <li className="pantry-entry" key={entry.id}>
                  <div>
                    <h3>{ingredient?.name ?? entry.ingredientKey}</h3>
                    <p>{entry.quantity} {entry.unit}</p>
                    <p>{entry.expiryDate ? `Expires ${entry.expiryDate}` : 'No expiry date'}</p>
                    <span className={`expiry-status expiry-status-${entry.expiryStatus}`}>
                      {STATUS_LABELS[entry.expiryStatus]}
                    </span>
                  </div>
                  <div className="pantry-entry-actions">
                    <Button variant="quiet" onClick={() => startEditing(entry)}>Edit {ingredient?.name ?? 'item'}</Button>
                    <Button variant="quiet" busy={busy} busyLabel="Deleting…" onClick={() => handleDelete(entry)}>
                      Delete {ingredient?.name ?? 'item'}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
