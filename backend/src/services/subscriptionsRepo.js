import { getDb } from './mongo.js';

const FREE_PLAN = { active: false, plan: 'free' };

function col() {
  return getDb().collection('subscriptions');
}

export async function getSubscription(userId) {
  const doc = await col().findOne({ userId });
  if (!doc) return { ...FREE_PLAN };
  const { userId: _u, updatedAt, ...sub } = doc;
  return sub;
}

export async function saveSubscription(userId, subscription) {
  await col().updateOne(
    { userId },
    { $set: { userId, ...subscription, updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  return subscription;
}
