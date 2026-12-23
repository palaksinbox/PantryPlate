import { useState } from 'react';
import { api } from '../../api/client.js';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { FormError } from '../../components/FormError.jsx';
import { LoadState } from '../../components/LoadState.jsx';
import { useLoad } from '../../hooks/useLoad.js';
import { IngredientForm } from '../pantry/IngredientForm.jsx';
import { RecipeForm } from './RecipeForm.jsx';

async function loadRecipes() {
  const [{ recipes }, { ingredients }] = await Promise.all([api('/recipes'), api('/pantry/ingredients')]);
  return { recipes, ingredients };
}

export default function RecipesPage() {
  const { data, error, reload, setData } = useLoad(loadRecipes);
  const [search, setSearch] = useState('');
  const [show, setShow] = useState('all');
  const [editing, setEditing] = useState(null); // null, 'new' or a recipe
  const [actionError, setActionError] = useState('');

  if (!data) {
    return <main className="content"><LoadState error={error} onRetry={reload} label="recipes" /></main>;
  }

  const text = search.trim().toLowerCase();
  const recipes = data.recipes.filter(
    (recipe) =>
      (show === 'all' || (show === 'own' ? recipe.isOwn : recipe.match.available === recipe.match.total)) &&
      [recipe.name, ...recipe.ingredients.map((item) => item.name)].some((word) => word.toLowerCase().includes(text)),
  );

  async function handleDelete(recipe) {
    if (!window.confirm(`Delete ${recipe.name}? This cannot be undone.`)) return;
    setActionError('');
    try {
      await api(`/recipes/${recipe.id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  function startEditing(recipe) {
    setEditing(recipe);
    window.scrollTo({ top: 0 });
  }

  return (
    <main className="content">
      <div className="page-head">
        <h1>Recipes</h1>
        {!editing && <Button onClick={() => setEditing('new')}>Add your own recipe</Button>}
      </div>
      <FormError message={actionError} />
      {editing && (
        <>
          <RecipeForm
            key={editing.id ?? 'new'}
            recipe={editing === 'new' ? null : editing}
            ingredients={data.ingredients}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
          <IngredientForm
            onAdded={(ingredient) =>
              setData({
                ...data,
                ingredients: [...data.ingredients, ingredient].sort((a, b) => a.name.localeCompare(b.name)),
              })
            }
          />
        </>
      )}
      <div>
        <Field
          label="Search by recipe or ingredient"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="row" role="radiogroup" aria-label="Show">
          {[['all', 'All'], ['ready', 'Ready to cook'], ['own', 'My recipes']].map(([value, label]) => (
            <label className="choice" key={value}>
              <input type="radio" name="show" checked={show === value} onChange={() => setShow(value)} /> {label}
            </label>
          ))}
        </div>
      </div>
      {recipes.length === 0 ? (
        <section className="empty-state">
          <h2>No recipes here</h2>
          <p>Try another search or filter, or add your own recipe.</p>
        </section>
      ) : (
        <ul className="cards">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} onEdit={startEditing} onDelete={handleDelete} />
          ))}
        </ul>
      )}
    </main>
  );
}

function RecipeCard({ recipe, onEdit, onDelete }) {
  const { match } = recipe;
  return (
    <li className="card">
      <h2>{recipe.name}</h2>
      <div className="row">
        <span className="badge">
          {match.available === match.total ? '✓ Ready to cook' : `Have ${match.available} of ${match.total}`}
        </span>
        {match.usesExpiring.length > 0 && <span className="badge badge-warn">Uses food expiring soon</span>}
      </div>
      {recipe.description && <p>{recipe.description}</p>}
      <p className="muted">
        Serves {recipe.servings}, {recipe.minutes} min{recipe.isOwn && ', your recipe'}
      </p>
      <details>
        <summary>Ingredients and steps</summary>
        <ul>
          {recipe.ingredients.map((item) => (
            <li key={item.ingredientKey}>
              {item.name}, {item.quantity} {item.unit}
              {item.missing > 0 && <span className="missing"> (need {item.missing} more)</span>}
            </li>
          ))}
        </ul>
        <ol>{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
      </details>
      {recipe.isOwn && (
        <div className="form-foot">
          <Button variant="quiet" aria-label={`Edit ${recipe.name}`} onClick={() => onEdit(recipe)}>Edit</Button>
          <Button variant="quiet" aria-label={`Delete ${recipe.name}`} onClick={() => onDelete(recipe)}>Delete</Button>
        </div>
      )}
    </li>
  );
}
