import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.jsx';
import { AuthProvider } from './AuthProvider.jsx';

const reply = (status, body) => new Response(JSON.stringify(body), { status });
const signedOut = () => reply(401, { error: { code: 'UNAUTHENTICATED', message: 'Please log in.' } });

/** Renders the app with one fake API answer per request, in order. */
function renderApp(path, ...answers) {
  const fetch = vi.fn();
  answers.forEach((answer) => fetch.mockImplementationOnce(async () => answer()));
  vi.stubGlobal('fetch', fetch);
  render(
    <MemoryRouter initialEntries={[path]}>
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

describe('signing in', () => {
  it('shows the home page after a login', async () => {
    renderApp('/login', signedOut, () => reply(200, { user: { id: '1', name: 'Asha' } }));
    await userEvent.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Hello, Asha' })).toBeTruthy();
  });

  it('shows a server error beside its field and clears it on typing', async () => {
    renderApp('/register', signedOut, () =>
      reply(409, { error: { code: 'EMAIL_TAKEN', message: 'Taken.', fields: { email: 'Already registered.' } } }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Create account' }));
    const email = screen.getByLabelText('Email');

    expect(await screen.findByText('Already registered.')).toBeTruthy();
    expect(email.getAttribute('aria-invalid')).toBe('true');

    await userEvent.type(email, 'a');
    expect(screen.queryByText('Already registered.')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers a retry when the server is down, instead of a login form', async () => {
    const down = () => {
      throw new TypeError('Failed to fetch');
    };
    renderApp('/', down, signedOut);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
  });
});
