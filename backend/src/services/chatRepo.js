import { getDb } from './mongo.js';

function col() {
  return getDb().collection('chats');
}

export async function getChatMessages(userId) {
  const doc = await col().findOne({ userId });
  return doc?.messages || [];
}

export async function saveChatMessages(userId, messages) {
  await col().updateOne(
    { userId },
    { $set: { userId, messages, updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  return messages;
}
