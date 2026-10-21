// server/middleware/subscription.js
// Gates the actual product behind an active subscription + enforces usage limits.
// Without this, anyone can sign up and use your Claude API for free.

const PLAN_LIMITS = {
  starter: { seats: 1, queriesPerMonth: 250 },
  growth: { seats: 5, queriesPerMonth: 1000 },
  firm: { seats: 15, queriesPerMonth: 3000 },
};

const FREE_TRIAL_QUERIES = 5; // lifetime, for users with no subscription

// Anonymous (logged-out) lookups are tracked separately in the `anonymous_trials`
// table via the consume_anon_trial RPC — see middleware/anonTrial.js. They never
// touch research_queries and do NOT count toward FREE_TRIAL_QUERIES above; once
// someone signs up they start this account trial fresh.

// Attach to any route that costs you money (i.e. your Claude lookup endpoint)
async function requireActiveSubscription(req, res, next) {
  const { data: profile } = await req.supabase
    .from('profiles')
    .select('firm_id')
    .eq('id', req.user.id)
    .maybeSingle(); // maybeSingle: doesn't throw when row is missing

  // No firm yet — allow a small lifetime trial so people can evaluate it
  if (!profile?.firm_id) {
    const { count } = await req.supabase
      .from('research_queries')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', req.user.id);

    if (count >= FREE_TRIAL_QUERIES) {
      return res.status(402).json({
        error: 'trial_exhausted',
        message: `You've used all ${FREE_TRIAL_QUERIES} free lookups. Set up your firm and choose a plan to continue.`,
      });
    }

    req.usage = { trial: true, used: count, limit: FREE_TRIAL_QUERIES };
    return next();
  }

  const { data: firm } = await req.supabase
    .from('firms')
    .select('plan, subscription_status, monthly_query_limit')
    .eq('id', profile.firm_id)
    .maybeSingle();

  if (!firm) {
    return res.status(403).json({ error: 'no_firm', message: 'Firm not found.' });
  }

  // Only active or trialing subscriptions get through
  if (!['active', 'trialing'].includes(firm.subscription_status)) {
    return res.status(402).json({
      error: 'subscription_required',
      message:
        firm.subscription_status === 'past_due'
          ? 'Your payment failed. Update your card in Billing to restore access.'
          : 'This firm does not have an active subscription. Choose a plan in Billing to continue.',
    });
  }

  // Monthly usage cap — protects your Claude API bill
  const limit = PLAN_LIMITS[firm.plan]?.queriesPerMonth ?? firm.monthly_query_limit;
  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const { count: used } = await req.supabase
    .from('research_queries')
    .select('*', { count: 'exact', head: true })
    .eq('firm_id', profile.firm_id)
    .gte('created_at', startOfMonth.toISOString());

  if (used >= limit) {
    return res.status(429).json({
      error: 'usage_limit_reached',
      message: `Your firm has used all ${limit} lookups for this month. Upgrade your plan or wait until next month.`,
    });
  }

  req.usage = { trial: false, used, limit, plan: firm.plan };
  req.firmId = profile.firm_id;
  next();
}

export { requireActiveSubscription, PLAN_LIMITS, FREE_TRIAL_QUERIES };
