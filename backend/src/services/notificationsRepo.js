import { getDb } from './mongo.js';

export const DEFAULT_PREFS = {
  workout: true,
  meal: true,
  progress: true,
  ai: false,
  morningTime: '07:00',
  eveningTime: '18:00',
};

function col() {
  return getDb().collection('notifications');
}

export async function getPrefs(userId) {
  const doc = await col().findOne({ userId });
  return doc?.prefs || { ...DEFAULT_PREFS };
}

export async function savePrefs(userId, prefs) {
  const merged = { ...(await getPrefs(userId)), ...prefs };
  await col().updateOne(
    { userId },
    { $set: { userId, prefs: merged, updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  return merged;
}

/** For cloud push scheduler — all users with saved prefs */
export async function listAllPrefs() {
  const docs = await col().find({}).toArray();
  return docs.map((d) => ({ userId: d.userId, prefs: d.prefs || { ...DEFAULT_PREFS } }));
}

export async function markCloudPushSent(userId, key) {
  const today = new Date().toISOString().slice(0, 10);
  const prefs = await getPrefs(userId);
  const lastCloudPush = { ...(prefs.lastCloudPush || {}), [key]: today };
  await savePrefs(userId, { ...prefs, lastCloudPush });
}
