import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const root = path.join(__dirname, '..', '..');
const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '../firebase/service-account.json';
const saPath = path.isAbsolute(rawSa)
  ? rawSa
  : path.resolve(path.join(__dirname, '..'), rawSa);
const gsPath = path.join(root, 'firebase', 'google-services.json');

console.log('NutriFlex FCM validation\n');

let ok = true;

if (fs.existsSync(saPath)) {
  const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  console.log('✓ service-account.json found');
  console.log('  project_id:', sa.project_id);
} else {
  console.log('✗ service-account.json missing at:', saPath);
  console.log('  → Firebase Console → Service accounts → Generate new private key');
  ok = false;
}

if (fs.existsSync(gsPath)) {
  console.log('✓ google-services.json found (Android FCM client)');
} else {
  console.log('○ google-services.json not found (optional for Expo Go; required for APK)');
  console.log('  → Firebase Console → Project settings → Your apps → Download google-services.json');
}

if (process.env.FCM_ENABLED === 'false') {
  console.log('○ FCM_ENABLED=false in .env');
} else {
  console.log('✓ FCM_ENABLED (default on)');
}

if (ok) {
  try {
    const admin = (await import('firebase-admin')).default;
    const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
    if (!admin.apps.length) {
      admin.initializeApp({ credential: admin.credential.cert(sa) });
    }
    console.log('✓ firebase-admin initialized successfully');
  } catch (e) {
    console.log('✗ firebase-admin init failed:', e.message);
    ok = false;
  }
}

console.log(ok ? '\nFCM backend ready.' : '\nFix the items above, then restart backend.');
process.exit(ok ? 0 : 1);
