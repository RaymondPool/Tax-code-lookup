// server/routes/firms.js
import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { PLAN_LIMITS } from '../middleware/subscription.js';

const router = express.Router();
const SEAT_LIMITS = {
  starter: PLAN_LIMITS.starter.seats,
  growth: PLAN_LIMITS.growth.seats,
  firm: PLAN_LIMITS.firm.seats,
};

// POST /api/firms — create a new firm, current user becomes the owner
router.post('/', requireAuth, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Firm name is required' });

  // Prevent creating a second firm if already in one
  const { data: existing } = await req.supabase
    .from('profiles')
    .select('firm_id')
    .eq('id', req.user.id)
    .maybeSingle();

  if (existing?.firm_id) {
    return res.status(400).json({ error: 'You already belong to a firm' });
  }

  const { data: firm, error: firmError } = await req.supabase
    .from('firms')
    .insert({
      name,
      plan: 'starter',
      seat_limit: SEAT_LIMITS.starter,
      subscription_status: 'inactive', // no access until they subscribe
    })
    .select()
    .single();

  if (firmError) return res.status(500).json({ error: firmError.message });

  const { error: profileError } = await req.supabase
    .from('profiles')
    .upsert({ id: req.user.id, firm_id: firm.id, role: 'owner' });

  if (profileError) return res.status(500).json({ error: profileError.message });

  res.status(201).json({ firm });
});

// GET /api/firms/me — get the current user's firm + seat usage
router.get('/me', requireAuth, async (req, res) => {
  const { data: profile } = await req.supabase
    .from('profiles')
    .select('firm_id, role')
    .eq('id', req.user.id)
    .maybeSingle();

  if (!profile?.firm_id) {
    return res.json({ firm: null });
  }

  const { data: firm } = await req.supabase
    .from('firms')
    .select('*')
    .eq('id', profile.firm_id)
    .maybeSingle();

  const { count: seatsUsed } = await req.supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('firm_id', profile.firm_id);

  res.json({ firm, role: profile.role, seatsUsed });
});

// POST /api/firms/join — join an existing firm via invite code
router.post('/join', requireAuth, async (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: 'Invite code is required' });

  const { data: firm, error: firmError } = await req.supabase
    .from('firms')
    .select('*')
    .eq('invite_code', inviteCode.toUpperCase())
    .maybeSingle();

  if (firmError || !firm) {
    return res.status(404).json({ error: 'Invalid invite code' });
  }

  const { count: seatsUsed } = await req.supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('firm_id', firm.id);

  if (seatsUsed >= firm.seat_limit) {
    return res.status(400).json({ error: 'This firm has no available seats. Ask the owner to upgrade.' });
  }

  const { error: profileError } = await req.supabase
    .from('profiles')
    .upsert({ id: req.user.id, firm_id: firm.id, role: 'member' });

  if (profileError) return res.status(500).json({ error: profileError.message });

  res.json({ firm });
});

export { SEAT_LIMITS };
export default router;
