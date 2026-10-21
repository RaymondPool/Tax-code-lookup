// server/middleware/anonTrial.js
// Lets unauthenticated visitors run a capped number of free lookups before being
// asked to sign up. If a Supabase JWT is present, this hands off to the existing
// auth + subscription flow untouched — anonymous logic only applies when logged out.

import crypto from 'crypto';
import { supabaseAdmin, requireAuth } from './auth.js';
import { requireActiveSubscription } from './subscription.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ANON_TRIAL_LIMIT = 5; // free lookups per anon_id (localStorage)
const ANON_IP_LIMIT = 10;   // hard cap per IP, closes the "clear localStorage" loophole

async function requireAuthOrAnonTrial(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return requireAuth(req, res, () => requireActiveSubscription(req, res, next));
  }

  const anonId = req.headers['x-anon-id'];
  if (!anonId || !UUID_RE.test(anonId)) {
    return res.status(400).json({ error: 'invalid_anon_id' });
  }

  const ipHash = crypto
    .createHash('sha256')
    .update(`${req.ip}:${process.env.ANON_HASH_SALT}`)
    .digest('hex');

  const { data, error } = await supabaseAdmin.rpc('consume_anon_trial', {
    p_anon: anonId,
    p_anon_limit: ANON_TRIAL_LIMIT,
    p_ip: ipHash,
    p_ip_limit: ANON_IP_LIMIT,
  });

  if (error) {
    console.error('consume_anon_trial error:', error);
    return res.status(500).json({ error: 'trial_check_failed' });
  }

  if (!data?.allowed) {
    return res.status(402).json({ error: 'trial_exhausted' });
  }

  req.isAnon = true;
  req.trialRemaining = data.remaining;
  next();
}

export { requireAuthOrAnonTrial };
