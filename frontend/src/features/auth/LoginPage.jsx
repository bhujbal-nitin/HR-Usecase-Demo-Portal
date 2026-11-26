import { useState } from 'react';
import { requestAccess } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { COUNTRIES } from './countries';

/** The sign-in form, and (behind the "Request access" link) a form to ask for an account. Brand panel on the left, form on the right. */
export default function LoginPage() {
  const { login } = useAuth();
  const [asking, setAsking] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('');
  const [sent, setSent] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await login(username, password);
    } catch (failure) {
      setError(failure.message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  const ask = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await requestAccess(fullName.trim(), phone.trim(), email.trim(), country);
      setSent(true);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  const switchTo = (requesting) => { setAsking(requesting); setError(''); setSent(false); };

  const logo = `${import.meta.env.BASE_URL}ae-icon.png`;

  return (
    <div className="login-split">
      <aside className="login-brand">
        <div className="login-brand-logo">
          <img src={logo} alt="" />
          <div><b>AutomationEdge</b><small>HR AI Agents · Portal</small></div>
        </div>
        <h2>{asking ? 'See the HR agents work, on your terms' : 'Agentic resolution for your HR operations'}</h2>
        <p>
          {asking
            ? 'Ask for access. An admin reviews your request and e-mails your login details.'
            : 'Resolve HR requests end to end with autonomous AI agents, without replacing the systems you already run.'}
        </p>
        <div className="login-brand-tag">Your systems keep the record. Not the workload.</div>
      </aside>

      <main className="login-formside">
        <form className="login-form" onSubmit={asking ? ask : submit}>
          <img className="login-form-logo" src={logo} alt="AutomationEdge" />
          <h1>{asking ? 'Request access' : 'Welcome'}</h1>
          <p className="login-sub">{asking ? 'Tell us who you are and we will set you up.' : 'Sign in to open the HR AI Agents portal.'}</p>

          {asking && sent && (
            <div className="login-note" role="status">
              <i className="fa-solid fa-circle-check" aria-hidden="true"></i> Your request was sent. When an admin approves it, your user name and password are e-mailed to <b>{email.trim()}</b>.
            </div>
          )}

          {asking && !sent && (
            <>
              <div className="login-field">
                <label htmlFor="req-name">Full name *</label>
                <div className="login-input">
                  <i className="fa-regular fa-user" aria-hidden="true"></i>
                  <input id="req-name" placeholder="Your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" autoFocus required />
                </div>
              </div>
              <div className="login-field">
                <label htmlFor="req-email">Business e-mail *</label>
                <div className="login-input">
                  <i className="fa-regular fa-envelope" aria-hidden="true"></i>
                  <input id="req-email" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </div>
              </div>
              <div className="login-two">
                <div className="login-field">
                  <label htmlFor="req-phone">Phone *</label>
                  <div className="login-input">
                    <i className="fa-solid fa-phone" aria-hidden="true"></i>
                    <input id="req-phone" type="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" pattern="[0-9+()\-.\s]{6,30}" title="Digits only, for example +91 98765 43210" required />
                  </div>
                </div>
                <div className="login-field">
                  <label htmlFor="req-country">Country *</label>
                  <div className="login-input">
                    <i className="fa-solid fa-globe" aria-hidden="true"></i>
                    <select id="req-country" className={country ? '' : 'is-empty'} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" required>
                      <option value="">Select</option>
                      {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          {!asking && (
            <>
              <div className="login-field">
                <label htmlFor="login-user">User name</label>
                <div className="login-input">
                  <i className="fa-regular fa-user" aria-hidden="true"></i>
                  <input id="login-user" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
                </div>
              </div>
              <div className="login-field">
                <label htmlFor="login-pass">Password</label>
                <div className="login-input">
                  <i className="fa-solid fa-lock" aria-hidden="true"></i>
                  <input id="login-pass" type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                  <button type="button" className="login-eye" aria-label={showPass ? 'Hide password' : 'Show password'} onClick={() => setShowPass((v) => !v)}>
                    <i className={`fa-regular ${showPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>
            </>
          )}

          {error && <div className="login-error" role="alert"><i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {error}</div>}

          {!(asking && sent) && (
            asking ? (
              <>
                <button type="submit" className="login-btn" disabled={busy || !fullName.trim() || !phone.trim() || !email.trim() || !country}>
                  {busy ? 'Sending…' : 'Submit request'}
                </button>
                <p className="login-fineprint">No credit card required. Takes about 30 seconds.</p>
              </>
            ) : (
              <button type="submit" className="login-btn" disabled={busy || !username || !password}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            )
          )}

          <p className="login-switch">
            {asking ? 'Already have a login?' : 'Need an account?'}{' '}
            <button type="button" className="login-link" onClick={() => switchTo(!asking)}>{asking ? 'Sign in' : 'Request access'}</button>
          </p>
        </form>
      </main>
    </div>
  );
}
