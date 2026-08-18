import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import PrototypeBanner from '../components/PrototypeBanner.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import SubmitButton from '../components/SubmitButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { EMAIL_MAX, PASSWORD_MAX, validateLoginInput } from '../utils/validation.js';

const DEMO_ACCOUNTS = [
  { email: 'elena.vasquez@carebridge.demo', label: 'Elena Vasquez', role: 'Patient · appendectomy' },
  { email: 'james.okonkwo@carebridge.demo', label: 'James Okonkwo', role: 'Patient · heart failure' },
  { email: 'priya.sharma@carebridge.demo', label: 'Priya Sharma', role: 'Patient · knee replacement' },
  { email: 'marcus.chen@carebridge.demo', label: 'Marcus Chen', role: 'Patient · pneumonia' },
  { email: 'sofia.vasquez@carebridge.demo', label: 'Sofia Vasquez', role: 'Caregiver · Elena' },
  { email: 'nurse.patel@carebridge.demo', label: 'Aisha Patel, RN', role: 'Nurse' },
  { email: 'coordinator.lee@carebridge.demo', label: 'David Lee', role: 'Care coordinator' }
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const lockRef = useRef(false);

  if (user) return <Navigate to="/" replace />;

  function pickAccount(nextEmail) {
    if (lockRef.current) return;
    setEmail(nextEmail);
    setPassword('demo1234');
    setError('');
  }

  async function submitLogin(nextEmail = email, nextPassword = password) {
    if (lockRef.current) return;
    const checked = validateLoginInput(nextEmail, nextPassword);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }

    lockRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      await login(checked.email, checked.password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'We could not sign you in. Please try again.');
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitLogin();
  }

  return (
    <div className="login-screen">
      <PrototypeBanner />
      <div className="login-grid">
        <section className="login-intro">
          <p className="eyebrow">Hospital discharge support</p>
          <h1>CareBridge AI</h1>
          <p className="lede">
            A simple way to review approved discharge instructions after leaving the hospital. Ask
            questions, see the source, and get a reminder when follow-up visits are coming up.
          </p>
          <p className="login-disclaimer">
            Academic prototype using fictional information only. This application does not replace a
            healthcare professional.
          </p>
          <ul className="promise-list">
            <li>Answers come only from the approved fictional packet</li>
            <li>No diagnosis, prescribing, or dose changes</li>
            <li>If the packet does not say, we send you back to the care team</li>
          </ul>
        </section>
        <section className="card login-card">
          <h2>Sign in to the prototype</h2>
          <p className="muted">Use a demo account. Password for every account is <code>demo1234</code>.</p>
          <ErrorAlert
            message={error}
            onDismiss={() => setError('')}
            onRetry={() => submitLogin()}
            retrying={submitting}
          />
          <form onSubmit={handleSubmit} className="stack" noValidate aria-busy={submitting}>
            <label>
              Email
              <input
                type="email"
                autoComplete="username"
                value={email}
                maxLength={EMAIL_MAX}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                maxLength={PASSWORD_MAX}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
                minLength={6}
              />
            </label>
            <SubmitButton processing={submitting} idleLabel="Sign in" busyLabel="Signing in…" />
          </form>
          <div className="demo-list">
            <p className="muted">Quick fill</p>
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="demo-chip"
                disabled={submitting}
                onClick={() => pickAccount(account.email)}
              >
                <strong>{account.label}</strong>
                <span>{account.role}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
