import dotenv from 'dotenv';
import dns from 'node:dns';
import { MongoClient } from 'mongodb';

dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dotenv.config();

const uri = process.env.MONGODB_URI?.trim();
console.log('MONGODB_URI set:', Boolean(uri));
console.log('First chars:', uri?.slice(0, 35));
console.log('Wrapped in quotes:', uri?.startsWith('"'));

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 12000,
  connectTimeoutMS: 12000,
});

try {
  console.log('Connecting…');
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || 'nutriflex');
  await db.command({ ping: 1 });
  console.log('SUCCESS: connected to database', db.databaseName);
  await client.close();
} catch (e) {
  console.error('FAILED:', e.name);
  console.error(e.message);
  process.exit(1);
}
