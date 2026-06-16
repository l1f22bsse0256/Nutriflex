/**
 * Run after filling MONGODB_URI and RESEND_API_KEY in backend/.env:
 *   node scripts/test-auth-setup.js
 *   node scripts/test-auth-setup.js user@example.com
 */
import dns from 'node:dns';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { isEmailConfigured, sendVerificationEmail } from '../src/services/emailService.js';

dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dotenv.config();

const uri = process.env.MONGODB_URI?.trim();
const testTo = process.argv[2] || 'test@example.com';

async function testMongo() {
  if (!uri) {
    console.log('❌ MONGODB_URI is empty — add your Atlas connection string to backend/.env');
    return false;
  }
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || 'nutriflex');
    await db.command({ ping: 1 });
    console.log(`✅ MongoDB connected: ${db.databaseName}`);
    return true;
  } catch (e) {
    console.log('❌ MongoDB failed:', e.message);
    return false;
  } finally {
    await client.close();
  }
}

async function testEmail() {
  if (!isEmailConfigured()) {
    console.log('❌ RESEND_API_KEY missing — sign up at https://resend.com (see docs/OTP_AUTH.md)');
    return false;
  }
  try {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const result = await sendVerificationEmail(testTo, code, 'login');
    if (result.sent) {
      console.log(`✅ NutriFlex email sent via Resend → ${testTo}`);
      return true;
    }
    if (result.devCode) {
      console.log(
        `⚠️ Email not delivered (${result.failureKind || 'unknown'}) — OTP devCode fallback is active for in-app verification`,
      );
      return true;
    }
    console.log('❌ Email not sent and no devCode fallback');
    return false;
  } catch (e) {
    console.log('❌ Email failed:', e.message);
    return false;
  }
}

const mongoOk = await testMongo();
const emailOk = await testEmail();

if (mongoOk && emailOk) {
  console.log('\n🎉 Auth setup complete — run: npm run restart');
} else {
  console.log('\nFix the items above, then run this script again.');
  process.exit(1);
}
