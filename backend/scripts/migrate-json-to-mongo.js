/**
 * One-time migration: backend/data/*.json → MongoDB collections
 *   node scripts/migrate-json-to-mongo.js
 */
import dns from 'node:dns';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectMongo, getDb, closeMongo } from '../src/services/mongo.js';

dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

function readJson(name, fallback) {
  const p = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

async function migrate() {
  await connectMongo();
  const db = getDb();

  const progress = readJson('progress', []);
  if (progress.length) {
    const col = db.collection('progress');
    let n = 0;
    for (const entry of progress) {
      const r = await col.updateOne({ id: entry.id }, { $set: entry }, { upsert: true });
      if (r.upsertedCount || r.modifiedCount) n++;
    }
    console.log(`✅ progress: ${n} entries`);
  }

  const chats = readJson('chats', {});
  let chatN = 0;
  for (const [userId, messages] of Object.entries(chats)) {
    await db.collection('chats').updateOne(
      { userId },
      { $set: { userId, messages, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
    chatN++;
  }
  if (chatN) console.log(`✅ chats: ${chatN} users`);

  const notifications = readJson('notifications', {});
  let notifN = 0;
  for (const [userId, prefs] of Object.entries(notifications)) {
    await db.collection('notifications').updateOne(
      { userId },
      { $set: { userId, prefs, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
    notifN++;
  }
  if (notifN) console.log(`✅ notifications: ${notifN} users`);

  const pushTokens = readJson('push-tokens', {});
  let tokN = 0;
  for (const [userId, tokens] of Object.entries(pushTokens)) {
    await db.collection('push_tokens').updateOne(
      { userId },
      { $set: { userId, tokens, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
    tokN++;
  }
  if (tokN) console.log(`✅ push_tokens: ${tokN} users`);

  const subscriptions = readJson('subscriptions', {});
  let subN = 0;
  for (const [userId, sub] of Object.entries(subscriptions)) {
    await db.collection('subscriptions').updateOne(
      { userId },
      { $set: { userId, ...sub, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
    subN++;
  }
  if (subN) console.log(`✅ subscriptions: ${subN} users`);

  const legacyUsers = readJson('users', []);
  let userN = 0;
  for (const u of legacyUsers) {
    const exists = await db.collection('users').findOne({ email: u.email?.toLowerCase() });
    if (exists) {
      await db.collection('users').updateOne(
        { id: exists.id },
        {
          $set: {
            profile: u.profile ?? exists.profile,
            plan: u.plan ?? exists.plan,
            updatedAt: new Date().toISOString(),
          },
        },
      );
    } else {
      await db.collection('users').insertOne({
        ...u,
        email: u.email?.toLowerCase(),
        emailVerified: u.emailVerified ?? true,
      });
      userN++;
    }
  }
  if (legacyUsers.length) console.log(`✅ users: merged ${legacyUsers.length} legacy (${userN} new)`);

  console.log('\n🎉 Migration complete');
  await closeMongo();
}

migrate().catch((e) => {
  console.error('Migration failed:', e.message);
  process.exit(1);
});
