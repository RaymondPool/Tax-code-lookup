// client/src/components/Billing.jsx
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Fill these in with your actual Stripe Price IDs from the Stripe Dashboard
const PLANS = [
  { key: 'starter', label: 'Starter', price: '$49/mo', seats: 1,  priceId: 'price_1U5w7WDvZpvlTaLoAMFuZp9D' },
  { key: 'growth',  label: 'Growth',  price: '$79/mo', seats: 5,  priceId: 'price_1U5w8BDvZpvlTaLoknb9zY6K' },
  { key: 'firm',    label: 'Firm',    price: '$129/mo', seats: 15, priceId: 'price_1U5w8mDvZpvlTaLopnkoyCfP' },
];

export default function Billing() {
  const { getAuthHeader } = useAuth();
  const [firm, setFirm] = useState(null);
  const [seatsUsed, setSeatsUsed] = useState(0);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFirm();
  }, []);

  async function fetchFirm() {
    const res = await fetch(`${API_BASE}/api/firms/me`, { headers: getAuthHeader() });
    const data = await res.json();
    setFirm(data.firm);
    setSeatsUsed(data.seatsUsed ?? 0);
    setRole(data.role);
    setLoading(false);
  }

  async function handleUpgrade(priceId) {
    const res = await fetch(`${API_BASE}/api/stripe/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ priceId }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url; // redirect to Stripe Checkout
  }

  async function handleManageBilling() {
    const res = await fetch(`${API_BASE}/api/stripe/portal`, { headers: getAuthHeader() });
    const data = await res.json();
    if (data.url) window.location.href = data.url; // redirect to Stripe portal
  }

  if (loading) return <p>Loading billing info…</p>;
  if (!firm) return <p>You're not part of a firm yet.</p>;

  return (
    <div style={{ maxWidth: 480, margin: '2rem auto', fontFamily: "'DM Sans', sans-serif" }}>
      <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", color: '#0B1E33' }}>Billing</h2>

      <div style={{ background: '#F4F6F8', borderRadius: 12, padding: '1.25rem', marginBottom: '1.5rem' }}>
        <p style={{ margin: 0, fontWeight: 700, color: '#0B1E33' }}>{firm.name}</p>
        <p style={{ margin: '0.25rem 0 0', color: '#6B7280', fontSize: '0.9rem' }}>
          Plan: <strong>{firm.plan}</strong> · Seats used: {seatsUsed}/{firm.seat_limit} · Status:{' '}
          {firm.subscription_status}
        </p>
        {role === 'owner' && (
          <p style={{ margin: '0.75rem 0 0', fontSize: '0.85rem', color: '#374151' }}>
            Invite code: <strong style={{ letterSpacing: '0.05em' }}>{firm.invite_code}</strong>
          </p>
        )}
      </div>

      {role === 'owner' && firm.subscription_status === 'active' && (
        <button onClick={handleManageBilling} style={btnStyle}>
          Manage Billing
        </button>
      )}

      {role === 'owner' && firm.subscription_status !== 'active' && (
        <>
          <p style={{ fontSize: '0.9rem', color: '#374151', marginBottom: '0.75rem' }}>Choose a plan:</p>
          {PLANS.map((p) => (
            <button key={p.key} onClick={() => handleUpgrade(p.priceId)} style={{ ...btnStyle, marginBottom: '0.5rem' }}>
              {p.label} — {p.price} ({p.seats} seats)
            </button>
          ))}
        </>
      )}
    </div>
  );
}

const btnStyle = {
  display: 'block',
  width: '100%',
  padding: '0.75rem',
  background: '#1BA6A0',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  fontWeight: 700,
  cursor: 'pointer',
};
