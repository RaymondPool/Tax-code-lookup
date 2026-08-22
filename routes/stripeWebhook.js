// server/routes/stripeWebhook.js
// FIX: previously the same router was mounted twice (raw + JSON-parsed), which
// made the webhook reachable through a JSON-parsed path where Stripe signature
// verification always fails. The webhook now lives alone in this file.
//
// Mount it in your main server file BEFORE express.json():
//   import stripeWebhook from './routes/stripeWebhook.js';
//   app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
//   app.use(express.json());

import express from 'express';
import { supabaseAdmin } from '../middleware/auth.js';
import Stripe from 'stripe';
import { PLAN_LIMITS } from '../middleware/subscription.js';

const router = express.Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRICE_TO_PLAN = {
  [process.env.STRIPE_PRICE_STARTER]: 'starter',
  [process.env.STRIPE_PRICE_GROWTH]: 'growth',
  [process.env.STRIPE_PRICE_FIRM]: 'firm',
};

function planFromPriceId(priceId) {
  const plan = PRICE_TO_PLAN[priceId] ?? 'starter';
  return {
    plan,
    seat_limit: PLAN_LIMITS[plan].seats,
    monthly_query_limit: PLAN_LIMITS[plan].queriesPerMonth,
  };
}

router.post('/', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Stripe webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const firmId = session.client_reference_id;

        // line_items aren't included by default — fetch them
        const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
        const priceId = lineItems.data[0]?.price?.id;

        await supabaseAdmin
          .from('firms')
          .update({
            stripe_customer_id: session.customer,
            stripe_subscription_id: session.subscription,
            subscription_status: 'active',
            ...planFromPriceId(priceId),
          })
          .eq('id', firmId);
        break;
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object;
        const priceId = sub.items.data[0]?.price?.id;
        const planInfo = planFromPriceId(priceId);

        await supabaseAdmin
          .from('firms')
          .update({ subscription_status: sub.status, ...planInfo })
          .eq('stripe_subscription_id', sub.id);

        // DOWNGRADE HANDLING: if the new plan has fewer seats than current
        // members, demote the most recently added members out of the firm so
        // they can't keep using paid access.
        const { data: firm } = await supabaseAdmin
          .from('firms')
          .select('id')
          .eq('stripe_subscription_id', sub.id)
          .maybeSingle();

        if (firm) {
          const { data: members } = await supabaseAdmin
            .from('profiles')
            .select('id, role, created_at')
            .eq('firm_id', firm.id)
            .order('created_at', { ascending: true });

          if (members && members.length > planInfo.seat_limit) {
            // Keep owner + earliest members up to the seat limit
            const keep = members.slice(0, planInfo.seat_limit).map((m) => m.id);
            const remove = members.filter((m) => !keep.includes(m.id) && m.role !== 'owner');

            for (const member of remove) {
              await supabaseAdmin
                .from('profiles')
                .update({ firm_id: null, role: 'member' })
                .eq('id', member.id);
            }
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        await supabaseAdmin
          .from('firms')
          .update({ subscription_status: 'canceled' })
          .eq('stripe_subscription_id', sub.id);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await supabaseAdmin
          .from('firms')
          .update({ subscription_status: 'past_due' })
          .eq('stripe_subscription_id', invoice.subscription);
        break;
      }
    }
  } catch (err) {
    console.error('Error handling Stripe webhook:', err);
    // Return 500 so Stripe retries — don't silently swallow
    return res.status(500).json({ error: 'Webhook handler failed' });
  }

  res.json({ received: true });
});

export default router;
