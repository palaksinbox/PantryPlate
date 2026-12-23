import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './components/Button.jsx';
import { FormError } from './components/FormError.jsx';
import { useAuth } from './features/auth/auth-context.js';

export default function HomePage() {
  const { user, logout } = useAuth();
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
        <Button variant="quiet" busy={busy} busyLabel="Logging out…" onClick={handleLogout}>
          Log out
        </Button>
      </header>
      <main className="content">
        <FormError message={error} />
        <h1>Hello, {user.name}</h1>
        <section className="empty-state">
          <h2>Your pantry is empty</h2>
          <p><Link to="/pantry">Add food to your pantry</Link> and keep track of what you have.</p>
        </section>
      </main>
    </>
  );
}
