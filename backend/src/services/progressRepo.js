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
