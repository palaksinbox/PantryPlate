import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { AuthContext } from './auth-context.js';

const SIGNED_OUT = { status: 'signed-out', user: null };
const signedIn = ({ user }) => ({ status: 'signed-in', user });

/** Holds who is logged in. The session itself lives in a cookie that scripts cannot read. */
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    api('/auth/me').then(
      (data) => !ignore && setState(signedIn(data)),
      (err) => !ignore && setState(err.status === 401 ? SIGNED_OUT : { status: 'error', user: null }),
    );
    return () => {
      ignore = true;
    };
  }, [attempt]);

  const value = {
    ...state,
    retry() {
      setState({ status: 'loading', user: null });
      setAttempt((n) => n + 1);
    },
    async login(details) {
      setState(signedIn(await api('/auth/login', { method: 'POST', body: details })));
    },
    async register(details) {
      setState(signedIn(await api('/auth/register', { method: 'POST', body: details })));
    },
    async logout() {
      await api('/auth/logout', { method: 'POST' });
      setState(SIGNED_OUT);
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}
