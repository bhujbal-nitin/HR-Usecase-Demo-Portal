import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { formatAccess } from '../features/admin/format';
import { getSession, signIn, signOut } from '../api/auth';
import { SESSION_ENDED_EVENT } from '../api/client';

const AuthContext = createContext(null);
const SHOWN_KEY = 'access-notice-shown';

const alreadyShown = (username) => {
  try { return sessionStorage.getItem(SHOWN_KEY) === (username || ''); } catch { return false; }
};
const forgetShown = () => {
  try { sessionStorage.removeItem(SHOWN_KEY); } catch { /* storage blocked: nothing to forget */ }
};

/** Pop up how many days of portal access are left (time-limited users only). */
function showAccessNotice(session) {
  if (!session?.accessType || session.accessType === 'lifetime') return;
  const a = formatAccess(session);
  if (a.isExpired) return;
  try { sessionStorage.setItem(SHOWN_KEY, session.username || ''); } catch { /* storage blocked: the notice still shows */ }
  const text = a.type === 'pending_days' ? `Your access is ${a.label}.` : `Your demo access has ${a.label}${a.sub ? ` (${a.sub.toLowerCase()})` : ''}.`;
  toast((t) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <span>{text}</span>
      <button type="button" aria-label="Close" onClick={() => toast.dismiss(t.id)} style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }}>✕</button>
    </span>
  ), {
    id: 'access-days',
    duration: 10000,
    icon: a.soon ? '⚠️' : '⏳',
    // Stands out from the white page: amber normally, red when 3 days or fewer are left.
    style: a.soon
      ? { background: '#FDECEC', color: '#7F1D1D', border: '1px solid #F87171', borderLeft: '5px solid #DC2626', fontWeight: 600, boxShadow: '0 8px 24px rgba(220, 38, 38, 0.25)' }
      : { background: '#FFF4E0', color: '#7C2D12', border: '1px solid #FDBA74', borderLeft: '5px solid #F97316', fontWeight: 600, boxShadow: '0 8px 24px rgba(249, 115, 22, 0.25)' },
  });
}

/** Who is signed in. `status` is 'loading' until the server has said whether login is on, 'error' if it could not be asked. */
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', authEnabled: false, authenticated: false, username: null, fullName: null, error: '' });

  const refresh = useCallback(async () => {
    try {
      const session = await getSession();
      setState({ status: 'ready', error: '', ...session });
      // Coming back with a session that is still signed in (refresh, new tab, next day): remind once per browser session.
      if (session.authenticated && !alreadyShown(session.username)) showAccessNotice(session);
    } catch (error) {
      setState((s) => ({ ...s, status: 'error', error: error.message }));
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Any call refused with 401 means the session ended (expired, or the backend was restarted with a new key).
  useEffect(() => {
    const ended = () => setState((s) => (s.authEnabled ? { ...s, authenticated: false } : s));
    window.addEventListener(SESSION_ENDED_EVENT, ended);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, ended);
  }, []);

  const login = useCallback(async (username, password) => {
    const session = await signIn(username, password);
    setState((s) => ({ ...s, ...session }));
    showAccessNotice(session);
  }, []);

  const logout = useCallback(async () => {
    forgetShown();
    try { await signOut(); } finally { setState((s) => ({ ...s, authenticated: false, username: null, fullName: null })); }
  }, []);

  const passwordChanged = useCallback(() => setState((s) => ({ ...s, mustChangePassword: false })), []);

  const value = useMemo(() => ({ ...state, login, logout, passwordChanged, retry: refresh }), [state, login, logout, passwordChanged, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
