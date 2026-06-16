import { v4 as uuidv4 } from 'uuid';
import { getDb } from './mongo.js';

function col() {
  return getDb().collection('subscription_transactions');
}

export async function insertTransaction(entry) {
  const doc = {
    id: entry.id || uuidv4(),
    userId: entry.userId,
    plan: entry.plan,
    status: entry.status || 'completed',
    amount: entry.amount,
    currency: entry.currency || 'USD',
    paymentProvider: entry.paymentProvider || 'stripe',
    transactionId: entry.transactionId,
    stripeSessionId: entry.stripeSessionId || null,
    purchaseDate: entry.purchaseDate || new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  await col().insertOne(doc);
  return doc;
}

export async function listTransactionsByUser(userId, limit = 20) {
  return col()
    .find({ userId })
    .sort({ purchaseDate: -1 })
    .limit(limit)
    .toArray();
}

export async function findTransactionBySessionId(stripeSessionId) {
  return col().findOne({ stripeSessionId });
}
