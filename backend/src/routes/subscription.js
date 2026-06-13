import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { getSubscription, saveSubscription } from '../services/subscriptionsRepo.js';

const router = Router();
router.use(requireMongo);

const PLANS = {
  monthly: { name: 'NutriFlex Premium', price: 499, currency: 'PKR', days: 30 },
  yearly: { name: 'NutriFlex Premium Annual', price: 3999, currency: 'PKR', days: 365 },
};

router.get('/plans', (_req, res) => {
  res.json({ plans: PLANS });
});

router.get('/status', authRequired, async (req, res) => {
  try {
    const subscription = await getSubscription(req.userId);
    res.json({ subscription });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/payment', authRequired, async (req, res) => {
  try {
    const { planId = 'monthly', phone, method = 'jazzcash' } = req.body;
    const plan = PLANS[planId];
    if (!plan) return res.status(400).json({ error: 'Invalid plan' });
    if (!phone?.trim()) {
      return res.status(400).json({ error: 'Mobile number required for JazzCash' });
    }
    const transactionId = `NF-${uuidv4().slice(0, 8).toUpperCase()}`;
    const subscription = {
      active: true,
      plan: planId,
      planName: plan.name,
      amount: plan.price,
      currency: plan.currency,
      method,
      phone: phone.trim(),
      transactionId,
      paidAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + plan.days * 86400000).toISOString(),
    };
    await saveSubscription(req.userId, subscription);
    res.json({
      success: true,
      message: 'Payment successful (mock JazzCash gateway)',
      transactionId,
      subscription,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
