import dotenv from 'dotenv';
import dns from 'node:dns/promises';
import { MongoClient } from 'mongodb';

dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dotenv.config();

const user = 'Nutriflex';
const pass = encodeURIComponent('BladeRunner2049@');
const dbName = process.env.MONGODB_DB || 'nutriflex';

const srv = await dns.resolveSrv('_mongodb._tcp.cluster0.pkry80u.mongodb.net');
console.log('SRV records:', srv.length);
const hosts = srv.map((r) => `${r.name}:${r.port}`).join(',');
const directUri = `mongodb://${user}:${pass}@${hosts}/${dbName}?ssl=true&authSource=admin&retryWrites=true&w=majority`;

console.log('Built URI hosts:', hosts.slice(0, 80) + '…');

const client = new MongoClient(directUri, {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
});

try {
  await client.connect();
  await client.db(dbName).command({ ping: 1 });
  console.log('SUCCESS via manual SRV → direct URI');
  console.log('\nUse this in backend/.env (replace MONGODB_URI):\n');
  console.log(`MONGODB_URI=${directUri}`);
  await client.close();
} catch (e) {
  console.error('FAIL:', e.message);
  process.exit(1);
}
