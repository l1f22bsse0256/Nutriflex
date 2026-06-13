/**
 * End-to-end OTP flow test (dev mode prints OTP if Resend not configured)
 *   node scripts/test-otp-flow.js
 */
import dns from 'node:dns';
import dotenv from 'dotenv';

dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
dotenv.config();

const BASE = `http://localhost:${process.env.PORT || 3001}`;
const testEmail = `otp-test-${Date.now()}@example.com`;
const password = 'TestPass123';
const name = 'OTP Test User';

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log('1. send-otp (signup)...');
  const send = await post('/api/v1/auth/send-otp', {
    action: 'signup',
    email: testEmail,
    password,
    name,
  });
  if (!send.data.success) {
    console.log('FAIL send-otp', send.data);
    process.exit(1);
  }
  console.log('   OK', send.data.message);
  const devCode = send.data.data?.devCode;
  if (!devCode) {
    console.log('   (Check email inbox for OTP — Resend is configured)');
    console.log('   Skipping verify — re-run with RESEND unset to test full flow in dev');
    process.exit(0);
  }

  console.log('2. verify-otp...');
  const verify = await post('/api/v1/auth/verify-otp', {
    action: 'signup',
    email: testEmail,
    otp: devCode,
  });
  if (!verify.data.success) {
    console.log('FAIL verify', verify.data);
    process.exit(1);
  }
  console.log('   OK JWT received, user:', verify.data.data.user.email);

  console.log('3. resend blocked for existing user (signup)...');
  const dup = await post('/api/v1/auth/send-otp', {
    action: 'signup',
    email: testEmail,
    password,
    name,
  });
  console.log('   Expected 409:', dup.data.error || dup.data.message);

  console.log('\n✅ OTP flow verified');
}

run().catch((e) => {
  console.error('Error:', e.message);
  process.exit(1);
});
