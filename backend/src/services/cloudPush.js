import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import { getTokens } from './pushTokensRepo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let messaging = null;
let initAttempted = false;

function resolveServiceAccountPath() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '../firebase/service-account.json';
  if (path.isAbsolute(raw)) return raw;
  return path.resolve(__dirname, '..', '..', raw.replace(/^\.\//, ''));
}

export function isFcmConfigured() {
  if (process.env.FCM_ENABLED === 'false') return false;
  const p = resolveServiceAccountPath();
  return fs.existsSync(p);
}

function getMessaging() {
  if (initAttempted) return messaging;
  initAttempted = true;
  if (!isFcmConfigured()) return null;
  try {
    const p = resolveServiceAccountPath();
    const serviceAccount = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (!admin.apps.length) {
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    }
    messaging = admin.messaging();
    console.log('Firebase FCM: initialized');
  } catch (e) {
    console.warn('Firebase FCM init failed:', e.message);
    messaging = null;
  }
  return messaging;
}

async function sendExpoPush(token, { title, body, data }) {
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: token,
      title,
      body,
      data: data || {},
      sound: 'default',
      priority: 'high',
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.errors?.[0]?.message || `Expo push ${res.status}`);
  }
  return json;
}

async function sendFcmNative(token, { title, body, data }) {
  const msg = getMessaging();
  if (!msg) throw new Error('FCM not configured — add firebase/service-account.json');
  return msg.send({
    token,
    notification: { title, body },
    data: Object.fromEntries(
      Object.entries(data || {}).map(([k, v]) => [k, String(v)]),
    ),
    android: { priority: 'high', notification: { channelId: 'nutriflex-reminders' } },
  });
}

export async function sendCloudPush(tokenEntry, payload) {
  if (!tokenEntry?.token) return { ok: false, error: 'missing token' };
  try {
    if (tokenEntry.provider === 'expo') {
      await sendExpoPush(tokenEntry.token, payload);
    } else {
      await sendFcmNative(tokenEntry.token, payload);
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function sendCloudPushToUser(userId, payload) {
  const tokens = await getTokens(userId);
  if (!tokens.length) {
    return { sent: 0, errors: ['No push tokens registered for this user'] };
  }
  let sent = 0;
  const errors = [];
  for (const entry of tokens) {
    const result = await sendCloudPush(entry, payload);
    if (result.ok) sent++;
    else errors.push(result.error);
  }
  return { sent, errors };
}

export { addToken as saveUserPushToken } from './pushTokensRepo.js';
