import { useState } from 'react';
import { api } from '../../api/client.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { FormError } from '../../components/FormError.jsx';
import { SelectField } from '../../components/SelectField.jsx';

let nextRowId = 0;
const newRow = (ingredientKey = '', quantity = '') => ({ id: (nextRowId += 1), ingredientKey, quantity: String(quantity) });

const toValues = (recipe) => ({
  name: recipe?.name ?? '',
  description: recipe?.description ?? '',
  servings: String(recipe?.servings ?? 2),
  minutes: String(recipe?.minutes ?? 30),
  steps: recipe?.steps.join('\n') ?? '',
});

export function RecipeForm({ recipe, ingredients, onSaved, onCancel }) {
  const [values, setValues] = useState(() => toValues(recipe));
  const [rows, setRows] = useState(() =>
    recipe ? recipe.ingredients.map((item) => newRow(item.ingredientKey, item.quantity)) : [newRow()],
  );
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const unitOf = (key) => ingredients.find((item) => item.key === key)?.unit;
  const changeRow = (id, change) => setRows(rows.map((row) => (row.id === id ? { ...row, ...change } : row)));
  const fieldProps = (name) => ({
    value: values[name],
    error: error?.fields?.[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...values,
      servings: Number(values.servings),
      minutes: Number(values.minutes),
      ingredients: rows.map((row) => ({ ingredientKey: row.ingredientKey, quantity: Number(row.quantity) })),
      steps: values.steps.split('\n').map((step) => step.trim()).filter(Boolean),
    };
    try {
      await (recipe
        ? api(`/recipes/${recipe.id}`, { method: 'PUT', body })
        : api('/recipes', { method: 'POST', body }));
      onSaved();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <form className="panel stack" onSubmit={handleSubmit}>
      <h2>{recipe ? `Edit ${recipe.name}` : 'Add your own recipe'}</h2>
      <FormError message={error && (error.fields?.ingredients ?? error.message)} />
      <div className="pantry-form">
        <Field label="Recipe name" required maxLength={80} {...fieldProps('name')} />
        <Field label="Servings" type="number" min="1" max="20" required {...fieldProps('servings')} />
        <Field label="Minutes" type="number" min="1" max="600" required {...fieldProps('minutes')} />
      </div>
      <Field label="Short description (optional)" maxLength={300} {...fieldProps('description')} />
      <h3>Ingredients</h3>
      {rows.map((row, index) => (
        <div className="item-row" key={row.id}>
          <SelectField
            label={`Ingredient ${index + 1}`}
            required
            value={row.ingredientKey}
            onChange={(event) => changeRow(row.id, { ingredientKey: event.target.value })}
          >
            <option value="">Choose…</option>
            {ingredients.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}
          </SelectField>
          <Field
            label={`Amount${unitOf(row.ingredientKey) ? ` (${unitOf(row.ingredientKey)})` : ''}`}
            type="number"
            min="0"
            step="any"
            required
            value={row.quantity}
            onChange={(event) => changeRow(row.id, { quantity: event.target.value })}
          />
          <Button
            variant="quiet"
            disabled={rows.length === 1}
            aria-label={`Remove ingredient ${index + 1}`}
            onClick={() => setRows(rows.filter((item) => item.id !== row.id))}
          >
            Remove
          </Button>
        </div>
      ))}
      <div>
        <Button variant="quiet" onClick={() => setRows([...rows, newRow()])}>+ Add another ingredient</Button>
      </div>
      <div className="field">
        <label htmlFor="recipe-steps">Steps, one per line</label>
        <textarea
          id="recipe-steps"
          required
          value={values.steps}
          onChange={(event) => setValues({ ...values, steps: event.target.value })}
        />
      </div>
      <div className="form-foot">
        <Button type="submit" busy={busy} busyLabel="Saving…">Save recipe</Button>
        <Button variant="quiet" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
