// client/src/components/CreateFirm.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export default function CreateFirm({ onCreated }) {
  const { getAuthHeader } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleCreate(e) {
    e.preventDefault();
    setBusy(true);
    setError('');

    const res = await fetch(`${API_BASE}/api/firms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();

    setBusy(false);
    if (!res.ok) return setError(data.error);
    onCreated?.(data.firm);
  }

  return (
    <div style={{ maxWidth: 400, margin: '2rem auto', fontFamily: "'DM Sans', sans-serif" }}>
      <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", color: '#0B1E33' }}>
        Set up your firm
      </h2>
      <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
        This is the account your team members will join. You start on the
        Starter plan (1 seat) — upgrade any time from Billing.
      </p>
      <form onSubmit={handleCreate}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Loffler Tax Law"
          required
          style={{
            width: '100%',
            padding: '0.6rem 0.75rem',
            borderRadius: 8,
            border: '1px solid #D1D5DB',
            fontSize: '1rem',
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
          {busy ? 'Creating…' : 'Create Firm'}
        </button>
      </form>
    </div>
  );
}
