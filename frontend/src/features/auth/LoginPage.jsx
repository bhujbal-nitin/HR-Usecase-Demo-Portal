import { useEffect, useState } from 'react';
import { requestAccess } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { COUNTRIES } from './countries';

const SLIDES = [
  {
    title: 'HR work. Resolved.',
    tag: 'Agents that finish the request, not just answer it.',
    copy: 'Onboarding, leave, reimbursement, payroll and offboarding run end to end across your HR systems, with a person approving only where it matters.',
    art: (
      <svg className="login-art" viewBox="0 0 200 150" aria-hidden="true">
        <rect x="26" y="96" width="34" height="46" rx="3" fill="#f6d15b" />
        <rect x="72" y="70" width="34" height="72" rx="3" fill="#f2a93b" />
        <rect x="118" y="38" width="34" height="104" rx="3" fill="#ef7d33" />
        <path d="M18 74 L62 50 L92 62 L150 22" fill="none" stroke="#1f6f8b" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M134 16 L160 14 L152 39 Z" fill="#1f6f8b" />
      </svg>
    ),
  },
  {
    title: 'Every step is visible.',
    tag: 'Watch the agent work, system by system.',
    copy: 'Each demo shows the agent talking to ServiceNow, the HRMS and AutomationEdge as it goes, so you can see exactly what happened and why.',
    art: (
      <svg className="login-art" viewBox="0 0 200 150" aria-hidden="true">
        <rect x="44" y="10" width="112" height="132" rx="10" fill="#fff" stroke="#e3dcd4" strokeWidth="2" />
        <rect x="74" y="4" width="52" height="16" rx="6" fill="#ef7d33" />
        {[46, 78, 110].map((y, i) => (
          <g key={y}>
            <circle cx="70" cy={y} r="10" fill="#3aa76d" />
            <path d={`M65 ${y} l4 4 l7 -8`} fill="none" stroke="#fff" strokeWidth="3" />
            <rect x="88" y={y - 4} width={[52, 44, 48][i]} height="8" rx="4" fill="#ece5dd" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    title: 'You stay in control.',
    tag: 'Approvals, access and records, in one place.',
    copy: 'HR approves what needs a human, admins decide who gets in and for how long, and your systems keep the record.',
    art: (
      <svg className="login-art" viewBox="0 0 200 150" aria-hidden="true">
        <g fill="none" stroke="#c9bfb4" strokeWidth="3" strokeLinecap="round">
          <path d="M100 42 V58" /><path d="M100 58 H44 V74" /><path d="M100 58 V74" /><path d="M100 58 H156 V74" /><path d="M100 102 V116" />
        </g>
        <rect x="64" y="14" width="72" height="28" rx="8" fill="#ef7d33" />
        <rect x="80" y="25" width="40" height="6" rx="3" fill="#fff" />
        <rect x="18" y="74" width="52" height="28" rx="8" fill="#f2a93b" />
        <rect x="74" y="74" width="52" height="28" rx="8" fill="#f2a93b" />
        <rect x="130" y="74" width="52" height="28" rx="8" fill="#f2a93b" />
        <rect x="70" y="116" width="60" height="26" rx="8" fill="#1f6f8b" />
        <path d="M90 129 l6 6 l14 -13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

/** The sign-in form, and (behind the "Request access" link) a form to ask for an account. A branded card with a slide show on the left, the form in a card on the right. */
export default function LoginPage() {
  const { login } = useAuth();
  const { theme, setTheme } = useTheme();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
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

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => setSlide((i) => (i + 1) % SLIDES.length), 7000);
    return () => clearInterval(timer);
  }, [paused]);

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
  const dark = theme === 'dark';

  return (
    <div className="login-split">
      <aside className="login-brand" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div className="login-hero-card">
          <div className="login-brand-logo">
            <img src={logo} alt="" />
            <div><b>HR AI Agents</b><small>Powered by AutomationEdge</small></div>
          </div>
          <div className="login-hero-bot"><img src={logo} alt="" /></div>
          <div className="login-slides" aria-roledescription="carousel" aria-label="What the portal does">
            {SLIDES.map((item, i) => (
              <section key={item.title} className={`login-slide${i === slide ? ' on' : ''}`} aria-roledescription="slide" aria-label={`${i + 1} of ${SLIDES.length}`} aria-hidden={i !== slide}>
                <h2>{item.title}</h2>
                <p className="login-hero-tag">{item.tag}</p>
                {item.art}
                <p className="login-hero-copy">{item.copy}</p>
              </section>
            ))}
          </div>
          <div className="login-dots" role="tablist" aria-label="Choose a slide">
            {SLIDES.map((item, i) => (
              <button key={item.title} type="button" className={i === slide ? 'on' : ''} aria-label={`Slide ${i + 1}`} aria-selected={i === slide} onClick={() => setSlide(i)}></button>
            ))}
          </div>
        </div>
      </aside>

      <main className="login-formside">
        <button type="button" className="login-theme" onClick={() => setTheme(dark ? 'light' : 'dark')} title={dark ? 'Light theme' : 'Dark theme'} aria-label={dark ? 'Light theme' : 'Dark theme'}>
          <i className={`fa-solid ${dark ? 'fa-sun' : 'fa-moon'}`}></i>
        </button>
        <form className="login-form" onSubmit={asking ? ask : submit}>
          <img className="login-form-logo" src={logo} alt="AutomationEdge" />
          <h1>{asking ? 'Request access' : 'Welcome back'}</h1>
          <p className="login-sub">{asking ? 'Tell us who you are and we will set you up.' : 'Sign in to continue to the HR AI Agents portal.'}</p>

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
                <i className="fa-solid fa-right-to-bracket" aria-hidden="true"></i> {busy ? 'Signing in…' : 'Sign in'}
              </button>
            )
          )}

          <p className="login-switch">
            {asking ? 'Already have a login?' : 'No account?'}{' '}
            <button type="button" className="login-link" onClick={() => switchTo(!asking)}>{asking ? 'Sign in' : 'Request access'}</button>
          </p>
        </form>
      </main>
    </div>
  );
}
