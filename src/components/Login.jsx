// client/src/components/Login.jsx
// FIXED: now handles Supabase's email confirmation step, which previously made
// signup look like it silently did nothing.
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const COPY = {
  signin: {
    title: 'Welcome back',
    subtitle: 'Bayou Bros AI Tax Research',
    submitLabel: 'Sign in',
    toggleText: 'New here? Create a free account',
  },
  signup: {
    title: 'Create your free account',
    subtitle: 'Save your research and keep going after your free lookups.',
    submitLabel: 'Create free account',
    toggleText: 'Already have an account? Sign in',
  },
};

export default function Login({ initialMode = 'signin', onBack }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState(initialMode); // signin | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const copy = COPY[mode];

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    if (mode === 'signin') {
      const { error } = await signIn(email, password);
      setBusy(false);
      if (error) setError(error.message);
      return;
    }

    const { data, error } = await signUp(email, password);
    setBusy(false);

    if (error) return setError(error.message);

    // If email confirmation is ON in Supabase, there's no session yet —
    // tell the user to check their inbox instead of leaving them staring
    // at an unchanged screen.
    if (data?.user && !data?.session) {
      setNotice(`Check ${email} for a confirmation link to finish setting up your account.`);
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        {onBack && (
          <button type="button" onClick={onBack} style={styles.back}>
            ← Try it without an account
          </button>
        )}
        <form onSubmit={handleSubmit}>
          <h1 style={styles.title}>{copy.title}</h1>
          <p style={styles.subtitle}>{copy.subtitle}</p>

          <label style={styles.label}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            style={styles.input}
          />

          <label style={styles.label}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            style={styles.input}
          />
          {mode === 'signup' && (
            <p style={styles.hint}>At least 8 characters.</p>
          )}

          {error && <p style={styles.error}>{error}</p>}
          {notice && <p style={styles.notice}>{notice}</p>}

          <button type="submit" disabled={busy} style={styles.button}>
            {busy ? 'Please wait…' : copy.submitLabel}
          </button>

          {mode === 'signup' && (
            <p style={styles.note}>
              We'll email you a link to confirm your address. Check spam if it doesn't show up in a minute.
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError('');
              setNotice('');
            }}
            style={styles.toggle}
          >
            {copy.toggleText}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0B1E33',
    fontFamily: "'DM Sans', sans-serif",
    padding: '1rem',
  },
  card: {
    background: '#ffffff',
    borderRadius: '12px',
    padding: '2rem',
    width: '100%',
    maxWidth: '380px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
    boxSizing: 'border-box',
  },
  back: {
    display: 'block',
    background: 'none',
    border: 'none',
    color: '#1BA6A0',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer',
    padding: 0,
    marginBottom: '1.25rem',
  },
  title: {
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: 'clamp(1.5rem, 7vw, 2rem)',
    lineHeight: 1.2,
    letterSpacing: '0.02em',
    color: '#0B1E33',
    margin: 0,
  },
  subtitle: {
    color: '#1BA6A0',
    fontSize: '0.85rem',
    fontWeight: 600,
    lineHeight: 1.4,
    marginTop: '0.4rem',
    marginBottom: '1.5rem',
  },
  label: {
    display: 'block',
    fontSize: '0.85rem',
    color: '#374151',
    marginBottom: '0.35rem',
    marginTop: '1rem',
  },
  input: {
    width: '100%',
    padding: '0.6rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #9CA3AF',
    background: '#ffffff',
    color: '#111827',
    fontSize: '1rem',
    boxSizing: 'border-box',
  },
  hint: { fontSize: '0.75rem', color: '#9CA3AF', margin: '0.35rem 0 0' },
  error: { color: '#DC2626', fontSize: '0.85rem', marginTop: '0.75rem' },
  notice: {
    color: '#065F46',
    background: '#ECFDF5',
    border: '1px solid #A7F3D0',
    borderRadius: 8,
    padding: '0.6rem 0.75rem',
    fontSize: '0.85rem',
    marginTop: '0.75rem',
  },
  button: {
    width: '100%',
    marginTop: '1.5rem',
    padding: '0.75rem',
    background: '#1BA6A0',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 700,
    fontSize: '1rem',
    cursor: 'pointer',
  },
  note: {
    fontSize: '0.75rem',
    color: '#6B7280',
    lineHeight: 1.4,
    margin: '0.6rem 0 0',
  },
  toggle: {
    display: 'block',
    width: '100%',
    marginTop: '1rem',
    background: 'none',
    border: 'none',
    color: '#0B1E33',
    fontSize: '0.85rem',
    textDecoration: 'underline',
    cursor: 'pointer',
  },
};
