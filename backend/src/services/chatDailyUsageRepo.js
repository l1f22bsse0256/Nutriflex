import { getDb } from './mongo.js';

function col() {
  return getDb().collection('chat_daily_usage');
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export async function getChatUsageToday(userId) {
  const doc = await col().findOne({ userId, dayKey: todayKey() });
  return doc?.count || 0;
}

export async function incrementChatUsage(userId) {
  const dayKey = todayKey();
  const result = await col().findOneAndUpdate(
    { userId, dayKey },
    {
      $inc: { count: 1 },
      $set: { updatedAt: new Date().toISOString() },
      $setOnInsert: { userId, dayKey },
    },
    { upsert: true, returnDocument: 'after' },
  );
  return result?.count || 1;
}
