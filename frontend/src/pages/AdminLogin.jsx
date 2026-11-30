import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import '../styles/admin.css';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState(state?.sentTo ?? '');
  const [codeSent, setCodeSent] = useState(Boolean(state?.sentTo));
  const [usePassword, setUsePassword] = useState(!state?.sentTo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    const resend = event.nativeEvent.submitter?.value === 'resend';
    const verifying = codeSent && !resend;
    const route = usePassword ? 'admin/login' : verifying ? 'admin/verify-otp' : 'send-otp';
    const body = usePassword ? { email, password: values.get('password') } :
      verifying ? { email, otp: values.get('otp').trim() } : { email, purpose: 'admin-login' };
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/auth/' + route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.message || 'Could not sign in. Try again.');
      if (!usePassword && !verifying) {
        setCodeSent(true);
        return;
      }
      if (data.destination !== '/admin/dashboard') throw new Error('Could not verify sign-in. Try again.');

      const from = state?.from;
      const isAdminPage = typeof from?.pathname === 'string' &&
        /^\/admin(?:\/|$)/.test(from.pathname) && !/^\/admin\/login\/?$/i.test(from.pathname);
      navigate(isAdminPage ? from : data.destination, { replace: true });
    } catch (failure) {
      setError(failure instanceof TypeError ? 'Could not connect. Try again.' : failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <img src="/logo.jpg" alt="Darja Fashion" width="56" height="56" />
        <h1 id="admin-login-title">Admin sign-in</h1>
        {codeSent && <p>Enter the six-digit code sent to {email} if the address has admin access.</p>}
        <form onSubmit={submit}>
          {codeSent ? (
            <label key="otp">
              Verification code
              <input name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
            </label>
          ) : (
            <label key="email">
              Email
              <input name="email" type="email" autoComplete="username" required value={email}
                onChange={event => setEmail(event.target.value)} />
            </label>
          )}
          {usePassword && <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>}
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {usePassword ? 'Sign in' : codeSent ? 'Verify and sign in' : 'Send verification code'}
          </button>
          {codeSent && <div className="admin-login-code-actions">
            <button type="submit" value="resend" formNoValidate disabled={busy}>Resend code</button>
            <button type="button" disabled={busy} onClick={() => { setCodeSent(false); setError(''); }}>Change email</button>
          </div>}
        </form>
        {!state?.sentTo && <button className="admin-login-method" type="button" disabled={busy} onClick={() => {
          setUsePassword(!usePassword);
          setCodeSent(false);
          setError('');
        }}>
          {usePassword ? 'Use an email code' : 'Use password instead'}
        </button>}
        <Link to="/">Back to storefront</Link>
      </section>
    </main>
  );
}
