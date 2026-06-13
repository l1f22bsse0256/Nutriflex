import bcrypt from 'bcryptjs';
import { getDb } from './mongo.js';
import { sendVerificationEmail } from './emailService.js';
import { checkOtpRateLimit } from './rateLimitService.js';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_LENGTH = 6;
const MAX_VERIFY_ATTEMPTS = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function codesCol() {
  return getDb().collection('verification_codes');
}

export function normalizeEmail(email) {
  return (email || '').toLowerCase().trim();
}

export function isValidEmail(email) {
  return EMAIL_RE.test(normalizeEmail(email));
}

/** API action → stored purpose */
export function normalizePurpose(action) {
  const a = (action || '').toLowerCase().trim();
  if (a === 'signup' || a === 'register') return 'signup';
  if (a === 'login') return 'login';
  if (a === 'reset' || a === 'forgot' || a === 'forgot-password') return 'reset';
  return null;
}

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function isValidOtp(code) {
  return /^\d{6}$/.test(String(code || '').trim());
}

export async function issueOtp({ email, purpose, passwordHash, name, skipRateLimit = false }) {
  if (!skipRateLimit) {
    const rate = await checkOtpRateLimit(email, purpose);
    if (!rate.ok) {
      const err = new Error(rate.error);
      err.status = 429;
      throw err;
    }
  }

  const code = generateCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await codesCol().deleteMany({ email, purpose, used: { $ne: true } });

  await codesCol().insertOne({
    email,
    purpose,
    codeHash,
    passwordHash: passwordHash || null,
    name: name || null,
    used: false,
    attempts: 0,
    expiresAt,
    createdAt: new Date(),
  });

  console.log('[issueOtp] passing user email to mailer:', email);
  const mailPurpose =
    purpose === 'signup' ? 'register' : purpose === 'reset' ? 'reset' : 'login';
  const mail = await sendVerificationEmail(email, code, mailPurpose);

  return {
    code: mail.devCode || null,
    emailSent: mail.sent,
    deliveryNote: mail.deliveryNote || null,
    expiresIn: Math.floor(OTP_TTL_MS / 1000),
  };
}

export async function verifyOtp({ email, purpose, code }) {
  const doc = await codesCol().findOne({ email, purpose });

  if (!doc) {
    return { ok: false, error: 'No verification code found. Request a new one.' };
  }
  if (doc.used) {
    return { ok: false, error: 'This code was already used. Request a new one.' };
  }
  if (new Date() > doc.expiresAt) {
    await codesCol().deleteOne({ _id: doc._id });
    return { ok: false, error: 'Verification code expired. Request a new one.' };
  }
  if (doc.attempts >= MAX_VERIFY_ATTEMPTS) {
    await codesCol().deleteOne({ _id: doc._id });
    return { ok: false, error: 'Too many failed attempts. Request a new code.' };
  }

  const match = await bcrypt.compare(String(code).trim(), doc.codeHash);
  if (!match) {
    await codesCol().updateOne({ _id: doc._id }, { $inc: { attempts: 1 } });
    return { ok: false, error: 'Invalid verification code' };
  }

  await codesCol().updateOne(
    { _id: doc._id },
    { $set: { used: true, verifiedAt: new Date() } },
  );
  await codesCol().deleteOne({ _id: doc._id });

  return { ok: true, passwordHash: doc.passwordHash, name: doc.name };
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}
