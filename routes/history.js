// server/routes/history.js
import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveSubscription } from '../middleware/subscription.js';

const router = express.Router();

// GET /api/history — get the logged-in user's saved research queries
router.get('/', requireAuth, async (req, res) => {
  const { data, error } = await req.supabase
    .from('research_queries')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ history: data });
});

// POST /api/history — save a new research query + answer
// Call this right after your existing Claude Haiku lookup returns a result
router.post('/', requireAuth, requireActiveSubscription, async (req, res) => {
  const { question, answer, ircSections } = req.body;

  if (!question || !answer) {
    return res.status(400).json({ error: 'question and answer are required' });
  }

  // Look up the user's firm_id so firm-mates can see shared history (Phase 3)
  const { data: profile } = await req.supabase
    .from('profiles')
    .select('firm_id')
    .eq('id', req.user.id)
    .maybeSingle(); // maybeSingle: no throw when the profile row is missing

  const { data, error } = await req.supabase
    .from('research_queries')
    .insert({
      user_id: req.user.id,
      firm_id: profile?.firm_id ?? null,
      question,
      answer,
      irc_sections: ircSections ?? [],
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ query: data });
});

// DELETE /api/history/:id — remove a saved query
router.delete('/:id', requireAuth, async (req, res) => {
  // FIX: previously returned 204 even when nothing matched. Now returns 404
  // so the frontend can tell the difference between "deleted" and "not yours".
  const { data, error } = await req.supabase
    .from('research_queries')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id) // safety: only delete your own
    .select();

  if (error) return res.status(500).json({ error: error.message });
  if (!data || data.length === 0) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.status(204).send();
});

export default router;
