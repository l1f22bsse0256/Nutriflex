import { getDb } from './mongo.js';

function col() {
  return getDb().collection('push_tokens');
}

export async function getTokens(userId) {
  const doc = await col().findOne({ userId });
  return doc?.tokens || [];
}

export async function saveTokens(userId, tokens) {
  await col().updateOne(
    { userId },
    { $set: { userId, tokens, updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  return tokens;
}

export async function addToken(userId, { token, platform, provider }) {
  const list = await getTokens(userId);
  const next = list.filter((t) => !(t.token === token || t.provider === provider));
  next.push({
    token,
    platform: platform || 'unknown',
    provider: provider || 'fcm',
    updatedAt: new Date().toISOString(),
  });
  const trimmed = next.slice(-5);
  await saveTokens(userId, trimmed);
  return trimmed;
}

/** userId → tokens[] for scheduler */
export async function listAllTokens() {
  const docs = await col().find({}).toArray();
  return Object.fromEntries(docs.map((d) => [d.userId, d.tokens || []]));
}
