import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { FormError } from '../../components/FormError.jsx';
import { SelectField } from '../../components/SelectField.jsx';
import { addIngredient } from './pantry-api.js';

/** Adds an ingredient that is not in the shared list. Only this user will see it. */
export function IngredientForm({ onAdded }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('g');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { ingredient } = await addIngredient({ name, unit });
      setName('');
      onAdded(ingredient);
    } catch (err) {
      setError(err.fields?.name ?? err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="panel">
      <summary>Can’t find an ingredient? Add your own</summary>
      <form className="pantry-form" onSubmit={handleSubmit}>
        <Field label="Ingredient name" value={name} maxLength={40} required onChange={(event) => setName(event.target.value)} />
        <SelectField label="Measured in" value={unit} onChange={(event) => setUnit(event.target.value)}>
          <option value="g">grams (g)</option>
          <option value="ml">millilitres (ml)</option>
          <option value="piece">pieces</option>
        </SelectField>
        <div className="pantry-form-actions">
          <Button type="submit" busy={busy} busyLabel="Adding…">Add ingredient</Button>
        </div>
      </form>
      <FormError message={error} />
    </details>
  );
}
