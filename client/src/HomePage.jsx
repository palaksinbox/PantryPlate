import { Link } from 'react-router-dom';
import { useAuth } from './features/auth/auth-context.js';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <main className="content">
      <h1>Hello, {user.name}</h1>
      <section className="empty-state">
        <h2>Start with your pantry</h2>
        <p>
          <Link to="/pantry">Open your pantry</Link> to add food and see what expires soon.
        </p>
      </section>
    </main>
  );
}
