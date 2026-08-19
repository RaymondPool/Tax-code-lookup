// server/routes/stripe.js
// JSON-parsed routes only. The webhook lives in stripeWebhook.js (it needs raw body).
import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import Stripe from 'stripe';

const router = express.Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const VALID_PRICE_IDS = [
  process.env.STRIPE_PRICE_STARTER,
  process.env.STRIPE_PRICE_GROWTH,
  process.env.STRIPE_PRICE_FIRM,
].filter(Boolean);

// POST /api/stripe/checkout — creates a Checkout Session for the firm owner
router.post('/checkout', requireAuth, async (req, res) => {
  const { priceId } = req.body;

  // Never trust a price ID from the frontend without validating it
  if (!VALID_PRICE_IDS.includes(priceId)) {
    return res.status(400).json({ error: 'Invalid plan selected' });
  }

  const { data: profile } = await req.supabase
    .from('profiles')
    .select('firm_id, role')
    .eq('id', req.user.id)
    .maybeSingle();

  if (!profile?.firm_id) {
    return res.status(400).json({ error: 'Create your firm before choosing a plan' });
  }
  if (profile.role !== 'owner') {
    return res.status(403).json({ error: 'Only the firm owner can manage billing' });
  }

  const { data: firm } = await req.supabase
    .from('firms')
    .select('stripe_customer_id')
    .eq('id', profile.firm_id)
    .maybeSingle();

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.FRONTEND_URL}/billing?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/billing?canceled=true`,
      client_reference_id: profile.firm_id,
      // Reuse the existing customer on upgrade so billing history stays together
      ...(firm?.stripe_customer_id
        ? { customer: firm.stripe_customer_id }
        : { customer_email: req.user.email }),
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err.message);
    res.status(500).json({ error: 'Could not start checkout. Try again.' });
  }
});

// GET /api/stripe/portal — Stripe-hosted billing portal (cancel, upgrade, update card)
router.get('/portal', requireAuth, async (req, res) => {
  const { data: profile } = await req.supabase
    .from('profiles')
    .select('firm_id, role')
    .eq('id', req.user.id)
    .maybeSingle();

  if (profile?.role !== 'owner') {
    return res.status(403).json({ error: 'Only the firm owner can manage billing' });
  }

  const { data: firm } = await req.supabase
    .from('firms')
    .select('stripe_customer_id')
    .eq('id', profile.firm_id)
    .maybeSingle();

  if (!firm?.stripe_customer_id) {
    return res.status(400).json({ error: 'No active subscription found for this firm' });
  }

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: firm.stripe_customer_id,
      return_url: `${process.env.FRONTEND_URL}/billing`,
    });
    res.json({ url: portalSession.url });
  } catch (err) {
    console.error('Stripe portal error:', err.message);
    res.status(500).json({ error: 'Could not open billing portal. Try again.' });
  }
});

export default router;
