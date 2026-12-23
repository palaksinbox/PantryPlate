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
});
