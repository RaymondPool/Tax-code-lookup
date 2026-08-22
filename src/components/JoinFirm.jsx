// client/src/components/JoinFirm.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function JoinFirm({ onJoined }) {
  const { getAuthHeader } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleJoin(e) {
    e.preventDefault();
    setBusy(true);
    setError('');

    const res = await fetch(`${API_BASE}/api/firms/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ inviteCode: code }),
    });
    const data = await res.json();

    setBusy(false);
    if (!res.ok) return setError(data.error);
    onJoined?.(data.firm);
  }

  return (
    <div style={{ maxWidth: 400, margin: '2rem auto', fontFamily: "'DM Sans', sans-serif" }}>
      <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", color: '#0B1E33' }}>
        Join your firm
      </h2>
      <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
        Enter the invite code your firm owner shared with you.
      </p>
      <form onSubmit={handleJoin}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. BRAVO-4F2K"
          required
          style={{
            width: '100%',
            padding: '0.6rem 0.75rem',
            borderRadius: 8,
            border: '1px solid #D1D5DB',
            fontSize: '1rem',
            letterSpacing: '0.05em',
            boxSizing: 'border-box',
            marginTop: '1rem',
          }}
        />
        {error && <p style={{ color: '#DC2626', fontSize: '0.85rem' }}>{error}</p>}
        <button
          type="submit"
          disabled={busy}
          style={{
            marginTop: '1rem',
            width: '100%',
            padding: '0.75rem',
            background: '#1BA6A0',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {busy ? 'Joining…' : 'Join Firm'}
        </button>
      </form>
    </div>
  );
}
