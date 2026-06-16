import { getDb } from './mongo.js';

const FREE_PLAN = {
  active: false,
  plan: 'free',
  status: 'inactive',
  planName: 'Free Plan',
  amount: 0,
  currency: 'USD',
  paymentProvider: null,
  transactionId: null,
  purchaseDate: null,
  expiresAt: null,
};

function col() {
  return getDb().collection('subscriptions');
}

export function isPremiumActive(sub) {
  if (!sub) return false;
  if (sub.plan === 'free' || !sub.active) return false;
  if (sub.status && sub.status !== 'active') return false;
  if (sub.expiresAt && new Date(sub.expiresAt) < new Date()) return false;
  return true;
}

export async function getSubscription(userId) {
  const doc = await col().findOne({ userId });
  if (!doc) return { ...FREE_PLAN };
  const { userId: _u, updatedAt, _id, ...sub } = doc;
  if (sub.expiresAt && new Date(sub.expiresAt) < new Date() && sub.active) {
    const expired = {
      ...sub,
      active: false,
      status: 'expired',
      plan: 'free',
      planName: 'Free Plan',
    };
    await col().updateOne({ userId }, { $set: { ...expired, updatedAt: new Date().toISOString() } });
    return expired;
  }
  return sub;
}

export async function saveSubscription(userId, subscription) {
  const payload = {
    userId,
    ...subscription,
    updatedAt: new Date().toISOString(),
  };
  await col().updateOne({ userId }, { $set: payload }, { upsert: true });
  return subscription;
}

export async function activatePremium(userId, details) {
  const purchaseDate = details.purchaseDate || new Date().toISOString();
  const expiresAt =
    details.expiresAt ||
    new Date(Date.now() + (details.days || 30) * 86400000).toISOString();

  const subscription = {
    active: true,
    plan: 'premium',
    status: 'active',
    planName: details.planName || 'NutriFlex Premium',
    amount: details.amount,
    currency: details.currency || 'USD',
    paymentProvider: details.paymentProvider || 'stripe',
    transactionId: details.transactionId,
    stripeSessionId: details.stripeSessionId || null,
    purchaseDate,
    expiresAt,
  };

  await saveSubscription(userId, subscription);
  return subscription;
}
