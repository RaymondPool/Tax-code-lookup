// client/src/lib/useResearchHistory.js
// FIX: saveQuery was previously trapped inside ResearchHistory.jsx and unreachable.
// It now lives here so BOTH your lookup page and the history sidebar can use it.

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export function useResearchHistory() {
  const { getAuthHeader, session } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/history`, { headers: getAuthHeader() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      setHistory(data.history ?? []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Call this from your lookup page right after Claude returns an answer
  const saveQuery = useCallback(
    async (question, answer, ircSections = []) => {
      const res = await fetch(`${API_BASE}/api/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ question, answer, ircSections }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      await fetchHistory();
      return data.query;
    },
    [session, fetchHistory]
  );

  const deleteQuery = useCallback(
    async (id) => {
      const res = await fetch(`${API_BASE}/api/history/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Could not delete that item');
      }
      setHistory((h) => h.filter((item) => item.id !== id));
    },
    [session]
  );

  return { history, loading, error, saveQuery, deleteQuery, refresh: fetchHistory };
}
