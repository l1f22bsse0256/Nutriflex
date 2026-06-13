import dns from 'node:dns';
import dnsPromises from 'node:dns/promises';
import { MongoClient } from 'mongodb';

// Windows often blocks default SRV DNS — use public resolvers for Atlas
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dns.setDefaultResultOrder('ipv4first');
dnsPromises.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

let client = null;
let db = null;

const CLIENT_OPTS = {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 20000,
};

/** mongodb+srv often hangs on Windows; resolve SRV via Google DNS then use mongodb:// */
async function resolveMongoUri(uri) {
  if (!uri.startsWith('mongodb+srv://')) return uri;

  const withoutScheme = uri.slice('mongodb+srv://'.length);
  const at = withoutScheme.indexOf('@');
  if (at < 0) return uri;

  const creds = withoutScheme.slice(0, at);
  const host = withoutScheme.slice(at + 1).split('/')[0].split('?')[0];
  const dbName = process.env.MONGODB_DB || 'nutriflex';

  const records = await dnsPromises.resolveSrv(`_mongodb._tcp.${host}`);
  if (!records.length) throw new Error(`No SRV records for cluster ${host}`);

  const hosts = records.map((r) => `${r.name}:${r.port}`).join(',');
  const resolved = `mongodb://${creds}@${hosts}/${dbName}?ssl=true&authSource=admin&retryWrites=true&w=majority`;
  console.log(`MongoDB: resolved SRV ${host} → ${records.length} shard host(s)`);
  return resolved;
}

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export function isMongoConnected() {
  return Boolean(db);
}

export async function connectMongo() {
  const rawUri = process.env.MONGODB_URI?.trim();
  if (!rawUri) {
    console.warn('MONGODB_URI not set — auth requires MongoDB (see docs/MONGODB_AUTH.md)');
    return null;
  }
  const uri = await resolveMongoUri(rawUri);
  client = new MongoClient(uri, CLIENT_OPTS);
  await client.connect();
  db = client.db(process.env.MONGODB_DB || 'nutriflex');
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('users').createIndex({ id: 1 }, { unique: true });
  await db.collection('verification_codes').createIndex({ email: 1, purpose: 1 });
  await db.collection('verification_codes').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.collection('otp_rate_limits').createIndex({ email: 1, purpose: 1, createdAt: 1 });
  await db.collection('otp_rate_limits').createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 });
  await db.collection('progress').createIndex({ userId: 1, date: -1 });
  await db.collection('progress').createIndex({ id: 1 }, { unique: true });
  await db.collection('chats').createIndex({ userId: 1 }, { unique: true });
  await db.collection('notifications').createIndex({ userId: 1 }, { unique: true });
  await db.collection('push_tokens').createIndex({ userId: 1 }, { unique: true });
  await db.collection('subscriptions').createIndex({ userId: 1 }, { unique: true });
  await db.collection('diets').createIndex({ userId: 1, cacheKey: 1 }, { unique: true });
  await db.collection('diets').createIndex({ userId: 1, updatedAt: -1 });
  await db.collection('exercise_media').createIndex({ nameKey: 1 }, { unique: true });
  await db.collection('workouts').createIndex({ userId: 1 }, { unique: true });
  console.log(`MongoDB connected: ${db.databaseName}`);
  return db;
}

export function getDb() {
  if (!db) throw new Error('MongoDB not connected. Set MONGODB_URI in backend/.env');
  return db;
}

export async function closeMongo() {
  if (client) await client.close();
  client = null;
  db = null;
}
