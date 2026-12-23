import { api } from '../../api/client.js';

export const getIngredients = () => api('/pantry/ingredients');
export const getPantryEntries = () => api('/pantry');
export const addPantryEntry = (entry) => api('/pantry', { method: 'POST', body: entry });
export const editPantryEntry = (id, changes) => api(`/pantry/${id}`, { method: 'PATCH', body: changes });
export const deletePantryEntry = (id) => api(`/pantry/${id}`, { method: 'DELETE' });
export const addIngredient = (ingredient) => api('/pantry/ingredients', { method: 'POST', body: ingredient });
