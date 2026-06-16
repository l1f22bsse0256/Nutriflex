import { getDb } from './mongo.js';

function col() {
  return getDb().collection('progress');
}

export async function listProgressByUser(userId) {
  return col().find({ userId }).sort({ date: -1 }).toArray();
}

export async function insertProgressEntry(entry) {
  await col().insertOne(entry);
  return entry;
}

export async function listProgressSummary(userId) {
  return col().find({ userId }).sort({ date: 1 }).toArray();
}

/** Replace today's water log for a user (one row per calendar day). */
export async function upsertWaterEntryForDay(userId, dayKey, glasses) {
  const existing = await col().findOne({ userId, type: 'water', dayKey });
  const payload = {
    userId,
    type: 'water',
    dayKey,
    glasses: Number(glasses),
    date: new Date(`${dayKey}T12:00:00.000Z`).toISOString(),
    note: `Water intake: ${glasses} glasses`,
  };

  if (existing) {
    await col().updateOne({ _id: existing._id }, { $set: payload });
    return { ...existing, ...payload, id: existing.id || String(existing._id) };
  }

  const entry = {
    id: `water-${dayKey}-${userId.slice(0, 8)}`,
    ...payload,
  };
  await col().insertOne(entry);
  return entry;
}
