// client/src/components/ResearchHistory.jsx
// FIXED: now consumes the shared useResearchHistory hook instead of trapping
// saveQuery inside this component where nothing could reach it.
import { useResearchHistory } from '../lib/useResearchHistory';

export default function ResearchHistory({ onSelect }) {
  const { history, loading, error, deleteQuery } = useResearchHistory();

  if (loading) return <p style={muted}>Loading history…</p>;
  if (error) return <p style={{ ...muted, color: '#DC2626' }}>Couldn't load history: {error}</p>;

  if (history.length === 0) {
    return <p style={muted}>No research saved yet. Every lookup you run will show up here.</p>;
  }

  return (
    <div>
      <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", color: '#0B1E33', marginBottom: '0.75rem' }}>
        Recent Research
      </h3>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {history.map((item) => (
          <li
            key={item.id}
            style={{
              padding: '0.75rem',
              borderBottom: '1px solid #E5E7EB',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
            }}
          >
            <div onClick={() => onSelect?.(item)} style={{ cursor: 'pointer', flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 600, color: '#0B1E33', fontSize: '0.9rem' }}>
                {item.question}
              </p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#9CA3AF' }}>
                {new Date(item.created_at).toLocaleDateString()}
              </p>
            </div>
            <button
              onClick={() => deleteQuery(item.id)}
              aria-label="Delete"
              style={{
                background: 'none',
                border: 'none',
                color: '#9CA3AF',
                cursor: 'pointer',
                fontSize: '1.1rem',
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const muted = { color: '#6B7280', fontSize: '0.9rem' };
