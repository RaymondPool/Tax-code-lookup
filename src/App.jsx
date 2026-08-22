import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import Login from './components/Login'
import { useResearchHistory } from './lib/useResearchHistory'
import ResearchHistory from './components/ResearchHistory'
import ResearchDisclaimer from './components/ResearchDisclaimer'
import Billing from './components/Billing'
import CreateFirm from './components/CreateFirm'
import JoinFirm from './components/JoinFirm'
import './App.css'
import ReactMarkdown from 'react-markdown';

const SCENARIOS = [
  "S-corp owner taking reasonable compensation",
  "Home office deduction for LLC member",
  "$45K vehicle purchase, 80% business use",
  "Client received crypto as payment",
  "Retirement contribution limits — self-employed",
  "Forgiven PPP loan income treatment",
]

export default function App() {
  const { user, loading: authLoading, getAuthHeader } = useAuth()
  const { saveQuery } = useResearchHistory()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const [view, setView] = useState(null)
  const [accountFirm, setAccountFirm] = useState(undefined)
  const [trialExhausted, setTrialExhausted] = useState(false)

  async function openAccount() {
    setView('account')
    setAccountFirm(undefined)
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/firms/me`, { headers: getAuthHeader() })
    const data = await res.json()
    setAccountFirm(data.firm ?? null)
  }

  async function runLookup() {
    if (!query.trim()) return
    setLoading(true)
    setResults(null)
    setError(null)
    setTrialExhausted(false)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ query })
      })
      const data = await res.json()
      console.log('Response data:', data)
      if (data.error === 'trial_exhausted') {
        setTrialExhausted(true)
      } else if (data.error) {
        setError(data.error)
      } else {
        const output = data.result ?? data
        setResults(output)
        try {
          const ircSections = typeof output === 'string'
            ? []
            : (output.codes ?? []).map(c => c.section)
          const answer = typeof output === 'string' ? output : JSON.stringify(output)
          await saveQuery(query, answer, ircSections)
        } catch (err) {
          console.error('Failed to save query to history:', err)
        }
      }
    } catch {
      setError('Something went wrong. Try again.')
    }
    setLoading(false)
  }

  if (authLoading) return null
  if (!user) return <Login />

  if (view === 'account') {
    return (
      <div style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem 1rem', maxWidth: 960, margin: '0 auto' }}>
        <button
          onClick={() => setView(null)}
          style={{ background: 'none', border: 'none', color: '#0369a1', cursor: 'pointer', fontSize: 14, padding: 0, marginBottom: '1.5rem' }}
        >
          ← Back to lookup
        </button>
        {accountFirm === undefined ? (
          <p style={{ color: '#6B7280' }}>Loading…</p>
        ) : accountFirm === null ? (
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 280 }}>
              <CreateFirm onCreated={(firm) => setAccountFirm(firm)} />
            </div>
            <div style={{ flex: 1, minWidth: 280 }}>
              <JoinFirm onJoined={(firm) => setAccountFirm(firm)} />
            </div>
          </div>
        ) : (
          <Billing />
        )}
      </div>
    )
  }

  return (
    <div className="lookup-layout" style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div className="lookup-main">
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'inline-block', fontSize: 11, fontWeight: 600, background: '#e0f2fe', color: '#0369a1', padding: '3px 10px', borderRadius: 6, marginBottom: 10 }}>
            Bayou Bros — AI Tax Research
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 600, margin: '0 0 6px' }}>Tax code lookup</h1>
          <p style={{ color: '#64748b', margin: 0 }}>Describe your client situation and get relevant IRC sections instantly.</p>
        </div>
        <button
          onClick={openAccount}
          style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 14px', fontSize: 13, color: '#475569', cursor: 'pointer', whiteSpace: 'nowrap', marginLeft: 16 }}
        >
          Account
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginBottom: 16 }}>
        {SCENARIOS.map(s => (
          <div key={s} onClick={() => setQuery(s)}
            style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 10px', fontSize: 12, color: '#475569', cursor: 'pointer', lineHeight: 1.4 }}>
            {s}
          </div>
        ))}
      </div>

      <div style={{ border: '1px solid #cbd5e1', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
        <textarea
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="e.g. My client is a sole proprietor who purchased a $45,000 vehicle for business use."
          style={{ width: '100%', minHeight: 100, padding: '14px 16px', fontSize: 15, border: 'none', outline: 'none', resize: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 14px', borderTop: '1px solid #f1f5f9' }}>
          <button onClick={runLookup} disabled={loading}
            style={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 500, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1 }}>
            {loading ? 'Looking up...' : 'Look up →'}
          </button>
        </div>
      </div>

      {trialExhausted && (
        <div style={{ background: '#FFF8E6', border: '1px solid #F0D68A', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
          <p style={{ margin: '0 0 6px', fontWeight: 600, color: '#7A5B00', fontSize: 14 }}>
            You've used all your free lookups.
          </p>
          <p style={{ margin: '0 0 10px', color: '#4A4032', fontSize: 13 }}>
            Set up your firm and choose a plan to continue.
          </p>
          <button
            onClick={openAccount}
            style={{ background: '#1BA6A0', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            Set up your firm →
          </button>
        </div>
      )}
      {error && (
        <div style={{ color: '#dc2626', background: '#fef2f2', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>
          {error}
        </div>
      )}

      {results && (
        <>
        {typeof results === 'string' ? (
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 24px', color: '#475569', lineHeight: 1.7 }}>
            <ReactMarkdown>{results}</ReactMarkdown>
          </div>
        ) : (
          <div>
            <div style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 14px', marginBottom: 12, fontSize: 13, color: '#475569' }}>
              <strong style={{ color: '#0f172a' }}>Scenario: </strong>{results.scenario_summary}
            </div>
            {results.codes.map((c, i) => (
              <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0369a1' }}>{c.section}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                    background: c.relevance === 'high' ? '#dcfce7' : c.relevance === 'medium' ? '#fef9c3' : '#f1f5f9',
                    color: c.relevance === 'high' ? '#166534' : c.relevance === 'medium' ? '#854d0e' : '#475569' }}>
                    {c.relevance === 'high' ? 'Primary' : c.relevance === 'medium' ? 'Related' : 'Consider'}
                  </span>
                </div>
                <div style={{ padding: '14px 16px' }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>{c.title}</div>
                  <div style={{ color: '#475569', fontSize: 14, lineHeight: 1.65, marginBottom: 12 }}>{c.summary}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                    <div style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 10px' }}>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Key limit</div>
                      <div style={{ fontSize: 13 }}>{c.key_limit}</div>
                    </div>
                    <div style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 10px' }}>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Watch out for</div>
                      <div style={{ fontSize: 13 }}>{c.watch_out}</div>
                    </div>
                  </div>
                  <div style={{ borderLeft: '3px solid #bae6fd', paddingLeft: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#0369a1', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Plain English</div>
                    <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.6 }}>{c.plain_language}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <ResearchDisclaimer />
        </>
      )}
      </div>
      <div className="lookup-sidebar">
        <ResearchHistory onSelect={(item) => setQuery(item.question)} />
      </div>
    </div>
  )
}