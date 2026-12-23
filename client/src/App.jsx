import { Navigate, Route, Routes } from 'react-router-dom';
import { Button } from './components/Button.jsx';
import HomePage from './HomePage.jsx';
import { TopBar } from './TopBar.jsx';
import AuthPage from './features/auth/AuthPage.jsx';
import PantryPage from './features/pantry/PantryPage.jsx';
import PlannerPage from './features/planner/PlannerPage.jsx';
import RecipesPage from './features/recipes/RecipesPage.jsx';
import ShoppingPage from './features/shopping/ShoppingPage.jsx';
import { useAuth } from './features/auth/auth-context.js';

export default function App() {
  const { status, retry } = useAuth();

  if (status === 'loading') {
    return <p className="full-page" role="status">Loading PlatePlan…</p>;
  }
  if (status === 'error') {
    return (
      <div className="full-page" role="alert">
        <h1>We can’t reach PlatePlan</h1>
        <p>Check that the server is running, then try again.</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }
  if (status === 'signed-out') {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <>
      <TopBar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/pantry" element={<PantryPage />} />
        <Route path="/recipes" element={<RecipesPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/shopping" element={<ShoppingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
