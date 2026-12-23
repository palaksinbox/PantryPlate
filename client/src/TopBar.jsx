import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Button } from './components/Button.jsx';
import { FormError } from './components/FormError.jsx';
import { useAuth } from './features/auth/auth-context.js';

/** Shown on every signed-in page, so there is always a way around and a way out. */
export function TopBar() {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleLogout() {
    setBusy(true);
    setError('');
    try {
      await logout();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <header className="top-bar">
        <span className="brand">PlatePlan</span>
        <nav aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/pantry">Pantry</NavLink>
          <NavLink to="/recipes">Recipes</NavLink>
          <NavLink to="/planner">Planner</NavLink>
          <NavLink to="/shopping">Shopping</NavLink>
          <Button variant="quiet" busy={busy} busyLabel="Logging out…" onClick={handleLogout}>
            Log out
          </Button>
        </nav>
      </header>
      {error && <div className="top-bar-error"><FormError message={error} /></div>}
    </>
  );
}
