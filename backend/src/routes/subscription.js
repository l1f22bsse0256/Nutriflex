import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { findUserById } from '../services/usersRepo.js';
import {
  getSubscription,
  isPremiumActive,
} from '../services/subscriptionsRepo.js';
import { listTransactionsByUser } from '../services/subscriptionTransactionsRepo.js';
import {
  createCheckoutSession,
  fulfillCheckoutSession,
  getPremiumPricing,
  isStripeConfigured,
} from '../services/stripeService.js';
import {
  FREE_FEATURES,
  PREMIUM_FEATURES,
  FREE_CHAT_DAILY_LIMIT,
} from '../services/premiumService.js';
import { getChatUsageToday } from '../services/chatDailyUsageRepo.js';

const router = Router();

router.get('/plans', (_req, res) => {
  const pricing = getPremiumPricing();
  res.json({
    plans: {
      free: {
        id: 'free',
        name: 'Free Plan',
        price: 0,
        currency: 'USD',
        features: FREE_FEATURES,
      },
      premium: {
        id: pricing.planId,
        name: pricing.name,
        price: pricing.amount,
        currency: pricing.currency,
        interval: pricing.interval,
        days: pricing.days,
        features: PREMIUM_FEATURES,
      },
    },
    stripeConfigured: isStripeConfigured(),
  });
});

router.get('/features', (_req, res) => {
  res.json({
    free: FREE_FEATURES,
    premium: PREMIUM_FEATURES,
    freeChatDailyLimit: FREE_CHAT_DAILY_LIMIT,
  });
});

router.use(requireMongo);

router.get('/status', authRequired, async (req, res) => {
  try {
    const subscription = await getSubscription(req.userId);
    const transactions = await listTransactionsByUser(req.userId);
    const chatUsed = await getChatUsageToday(req.userId);
    res.json({
      subscription: {
        ...subscription,
        isPremium: isPremiumActive(subscription),
      },
      transactions: transactions.map(({ _id, userId: _u, ...t }) => t),
      chatUsage: {
        used: chatUsed,
        limit: isPremiumActive(subscription) ? null : FREE_CHAT_DAILY_LIMIT,
      },
      stripeConfigured: isStripeConfigured(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/checkout', authRequired, async (req, res) => {
  try {
    if (!isStripeConfigured()) {
      return res.status(503).json({
        error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to backend/.env',
      });
    }
    const user = await findUserById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const session = await createCheckoutSession(user.id, user.email, {
      successUrl: req.body?.successUrl,
      cancelUrl: req.body?.cancelUrl,
    });
    res.json(session);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

router.post('/confirm', authRequired, async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId?.trim()) {
      return res.status(400).json({ error: 'sessionId is required' });
    }
    const result = await fulfillCheckoutSession(sessionId.trim(), req.userId);
    const subscription = result.subscription || (await getSubscription(req.userId));
    res.json({
      success: true,
      message: result.alreadyProcessed
        ? 'Premium already active for this payment'
        : 'Premium activated successfully',
      subscription: {
        ...subscription,
        isPremium: isPremiumActive(subscription),
      },
      transaction: result.transaction,
    });
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message, code: e.code });
  }
});

/** Legacy JazzCash route — redirects clients to Stripe checkout */
router.post('/payment', authRequired, async (req, res) => {
  res.status(410).json({
    error: 'JazzCash mock payment removed. Use POST /api/subscription/checkout with Stripe Test Mode.',
    code: 'USE_STRIPE',
  });
});

export default router;
