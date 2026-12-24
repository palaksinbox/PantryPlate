import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PantryPage from './PantryPage.jsx';

const catalog = {
  ingredients: [
    { key: 'rice', name: 'Rice', unit: 'g' },
    { key: 'milk', name: 'Milk', unit: 'ml' },
  ],
};
const emptyPantry = { entries: [] };
const reply = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status });
const catalogResponse = () => reply(200, catalog);
const emptyResponse = () => reply(200, emptyPantry);

function renderPantry(fetch) {
  vi.stubGlobal('fetch', fetch);
  return render(<PantryPage />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('pantry page', () => {
  it('loads the catalog from the API and shows the empty state', async () => {
    const fetch = vi.fn((url) => Promise.resolve(url.endsWith('/ingredients') ? catalogResponse() : emptyResponse()));
    renderPantry(fetch);

    expect(await screen.findByText('Your pantry is empty')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Rice' })).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith('/api/v1/pantry/ingredients', expect.any(Object));
  });

  it('adds an item and displays returned pantry data', async () => {
    const entry = {
      id: 'abc123',
      ingredientKey: 'rice',
      quantity: 1500,
      unit: 'g',
      expiryDate: null,
      expiryStatus: 'fine',
    };
    const fetch = vi.fn((url, options) => {
      if (url.endsWith('/ingredients')) return Promise.resolve(catalogResponse());
      if (url.endsWith('/pantry') && options?.method === 'POST') return Promise.resolve(reply(201, { entry }));
      return Promise.resolve(reply(200, { entries: [entry] }));
    });
    renderPantry(fetch);
    await userEvent.type(await screen.findByLabelText('Quantity (g)'), '1.5');
    await userEvent.selectOptions(screen.getByLabelText('Input unit'), 'kg');
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }));

    expect(await screen.findByText('1500 g')).toBeTruthy();
    expect(fetch.mock.calls.some(([url, options]) =>
      url.endsWith('/pantry') && options?.method === 'POST' &&
      JSON.parse(options.body).quantity === 1.5 && JSON.parse(options.body).unit === 'kg',
    )).toBe(true);
  });

  it('submits the default ingredient with its default unit without touching either dropdown', async () => {
    const entry = {
      id: 'default-unit-entry',
      ingredientKey: 'rice',
      quantity: 500,
      unit: 'g',
      expiryDate: null,
      expiryStatus: 'fine',
    };
    const fetch = vi.fn((url, options) => {
      if (url.endsWith('/ingredients')) return Promise.resolve(catalogResponse());
      if (url.endsWith('/pantry') && options?.method === 'POST') return Promise.resolve(reply(201, { entry }));
      return Promise.resolve(reply(200, { entries: [entry] }));
    });
    renderPantry(fetch);
    await userEvent.type(await screen.findByLabelText('Quantity (g)'), '500');
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }));

    const post = fetch.mock.calls.find(([url, options]) => url.endsWith('/pantry') && options?.method === 'POST');
    expect(post).toBeDefined();
    expect(JSON.parse(post[1].body)).toMatchObject({ ingredientKey: 'rice', quantity: 500, unit: 'g' });
    expect(await screen.findByText('500 g')).toBeTruthy();
  });

  it('shows an error and offers a retry when the API fails', async () => {
    const fetch = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(catalogResponse())
      .mockResolvedValueOnce(emptyResponse());
    renderPantry(fetch);
    expect(await screen.findByRole('alert')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByText('Your pantry is empty')).toBeTruthy());
  });

  it('moves to the filled-in form when Edit is clicked', async () => {
    const entry = { id: '1', ingredientKey: 'milk', quantity: 500, unit: 'ml', expiryDate: null, expiryStatus: 'fine' };
    renderPantry(vi.fn(async (url) => (url.endsWith('/ingredients') ? catalogResponse() : reply(200, { entries: [entry] }))));
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Milk' }));

    expect(document.activeElement).toBe(screen.getByLabelText('Quantity (ml)'));
    expect(document.activeElement.value).toBe('500');
  });

});
