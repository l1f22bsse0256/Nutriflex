/**
 * Validates required environment variables at startup.
 * Exits the process if critical vars are missing.
 */
import dotenv from 'dotenv';

dotenv.config();

export function validateEnv() {
  const missing = [];

  if (!process.env.JWT_SECRET?.trim()) {
    missing.push('JWT_SECRET');
  }
  if (!process.env.MONGODB_URI?.trim()) {
    missing.push('MONGODB_URI');
  }

  if (missing.length) {
    console.error('\nNutriFlex startup failed — missing required environment variables:');
    for (const key of missing) {
      console.error(`  • ${key}`);
    }
    console.error('\nCopy backend/.env.example → backend/.env and set the values above.\n');
    process.exit(1);
  }

  if (!process.env.RESEND_API_KEY?.trim()) {
    console.warn('RESEND_API_KEY not set — OTP emails disabled; in-app dev codes used instead');
  }

  const fromEmail = process.env.NUTRIFLEX_FROM_EMAIL?.trim() || 'onboarding@resend.dev';
  if (fromEmail.endsWith('@resend.dev')) {
    console.warn(
      'Resend sandbox sender (onboarding@resend.dev) — verify a domain and set NUTRIFLEX_FROM_EMAIL for production delivery',
    );
  }
}
