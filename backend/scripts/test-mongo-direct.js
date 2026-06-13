import dotenv from 'dotenv';
import dns from 'node:dns';
import { MongoClient } from 'mongodb';

dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dns.setDefaultResultOrder('ipv4first');
dotenv.config();

const opts = { serverSelectionTimeoutMS: 15000, connectTimeoutMS: 15000, socketTimeoutMS: 15000 };

const directUri =
  'mongodb://Nutriflex:BladeRunner2049%40@ac-ak3axb1-shard-00-00.pkry80u.mongodb.net:27017,ac-ak3axb1-shard-00-01.pkry80u.mongodb.net:27017,ac-ak3axb1-shard-00-02.pkry80u.mongodb.net:27017/nutriflex?ssl=true&replicaSet=atlas-ak3axb1-shard-0&authSource=admin&retryWrites=true&w=majority';

const srvUri = process.env.MONGODB_URI?.trim();

async function tryConnect(label, uri) {
  console.log(`\n--- ${label} ---`);
  const client = new MongoClient(uri, opts);
  try {
    await client.connect();
    await client.db('nutriflex').command({ ping: 1 });
    console.log('OK');
    await client.close();
    return true;
  } catch (e) {
    console.error('FAIL:', e.message.slice(0, 200));
    try {
      await client.close();
    } catch {
      /* ignore */
    }
    return false;
  }
}

await tryConnect('SRV URI', srvUri);
await tryConnect('Direct URI (guessed replicaSet)', directUri);
