import { getDb } from './mongo.js';

const WINDOW_MS = Number(process.env.OTP_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000;
const MAX_REQUESTS = Number(process.env.OTP_RATE_LIMIT_MAX) || 3;

function rateCol() {
  return getDb().collection('otp_rate_limits');
}

export async function ensureRateLimitIndexes() {
  const col = rateCol();
  await col.createIndex({ email: 1, purpose: 1, createdAt: 1 });
  await col.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 });
}

export async function checkOtpRateLimit(email, purpose) {
  const since = new Date(Date.now() - WINDOW_MS);
  const count = await rateCol().countDocuments({
    email,
    purpose,
    createdAt: { $gte: since },
  });

  if (count >= MAX_REQUESTS) {
    const minutes = Math.ceil(WINDOW_MS / 60000);
    return {
      ok: false,
      error: `Too many OTP requests. Please wait ${minutes} minutes before trying again.`,
    };
  }

  await rateCol().insertOne({ email, purpose, createdAt: new Date() });
  return { ok: true };
}
