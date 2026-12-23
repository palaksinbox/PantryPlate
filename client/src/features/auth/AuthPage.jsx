import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { FormError } from '../../components/FormError.jsx';
import { useAuth } from './auth-context.js';

const COPY = {
  login: {
    title: 'Log in',
    busy: 'Logging in…',
    question: 'New here?',
    link: { to: '/register', label: 'Create an account' },
  },
  register: {
    title: 'Create account',
    busy: 'Creating account…',
    question: 'Already have an account?',
    link: { to: '/login', label: 'Log in' },
  },
};

export default function AuthPage({ mode }) {
  const auth = useAuth();
  const isRegister = mode === 'register';
  const copy = COPY[mode];

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Typing in a field clears its old error.
  const fieldProps = (name) => ({
    name,
    value: values[name],
    error: error?.fields[name],
    onChange(event) {
      setValues({ ...values, [name]: event.target.value });
      setError(error && { ...error, message: '', fields: { ...error.fields, [name]: undefined } });
    },
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { name, email, password } = values;
      // On success the app switches screens, so there is nothing left to update here.
      await (isRegister ? auth.register({ name, email, password }) : auth.login({ email, password }));
    } catch (err) {
      setError({ message: err.message, fields: err.fields ?? {} });
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-intro">
        <span className="brand">PlatePlan</span>
        <ul>
          <li>Plan what you eat.</li>
          <li>Use what you have.</li>
          <li>Buy only what’s missing.</li>
        </ul>
      </aside>
      <main className="auth-main">
        {/* The server checks every field, so its messages are the only ones to maintain. */}
        <form onSubmit={handleSubmit} noValidate>
          <h1>{copy.title}</h1>
          <FormError message={error?.message} />
          {isRegister && <Field label="Name" autoComplete="name" {...fieldProps('name')} />}
          <Field label="Email" type="email" autoComplete="email" {...fieldProps('email')} />
          <Field
            label="Password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            hint={isRegister ? 'At least 8 characters' : undefined}
            {...fieldProps('password')}
          />
          <Button type="submit" busy={busy} busyLabel={copy.busy}>
            {copy.title}
          </Button>
          <p className="auth-switch">
            {copy.question} <Link to={copy.link.to}>{copy.link.label}</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
