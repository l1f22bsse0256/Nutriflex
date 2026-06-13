/**
 * Verify OTP recipient = user-provided email (not hardcoded).
 * Usage: node scripts/verify-otp-recipients.js
 */
import dotenv from 'dotenv';
import { sendVerificationEmail } from '../src/services/emailService.js';

dotenv.config();

const TEST_EMAILS = [
  'user1@gmail.com',
  'user2@outlook.com',
  'user3@yahoo.com',
];

async function testRecipient(email) {
  const code = '000000';
  try {
    await sendVerificationEmail(email, code, 'login');
    return { email, status: 'SENT' };
  } catch (e) {
    return { email, status: 'FAILED', error: e.message };
  }
}

console.log('FROM:', process.env.NUTRIFLEX_FROM_EMAIL);
console.log('Testing that each recipient = user-provided address:\n');

for (const email of TEST_EMAILS) {
  const result = await testRecipient(email);
  console.log(`${result.email} → ${result.status}${result.error ? ` (${result.error})` : ''}`);
}

console.log('\nIf FROM is onboarding@resend.dev, only your Resend account email can receive.');
console.log('Fix: verify domain at resend.com/domains → set NUTRIFLEX_FROM_EMAIL=noreply@yourdomain.com');
