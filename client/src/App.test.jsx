import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { AuthProvider } from './features/auth/AuthProvider.jsx';

const ANSWERS = {
  '/api/v1/auth/me': { user: { id: '1', name: 'Asha' } },
  '/api/v1/pantry/ingredients': { ingredients: [{ key: 'rice', name: 'Rice', unit: 'g' }] },
  '/api/v1/pantry': { entries: [] },
};

function renderSignedIn() {
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (url === '/api/v1/auth/logout') return new Response(null, { status: 204 });
    return new Response(JSON.stringify(ANSWERS[url]), { status: 200 });
  }));
  render(
    <MemoryRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('signed-in pages', () => {
  it('does not claim the pantry is empty on the home page', async () => {
    renderSignedIn();
    expect(await screen.findByRole('heading', { name: 'Hello, Asha' })).toBeTruthy();
    expect(screen.queryByText(/pantry is empty/i)).toBeNull();
  });

  it('can reach the pantry, go home and log out from the top bar', async () => {
    renderSignedIn();
    await userEvent.click(await screen.findByRole('link', { name: 'Pantry' }));
    expect(await screen.findByRole('heading', { name: 'Your pantry' })).toBeTruthy();

    await userEvent.click(screen.getByRole('link', { name: 'Home' }));
    expect(screen.getByRole('heading', { name: 'Hello, Asha' })).toBeTruthy();

    await userEvent.click(screen.getByRole('link', { name: 'Pantry' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
  });
});
