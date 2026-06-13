/**
 * @deprecated All app data now lives in MongoDB (see *Repo.js services).
 * This module remains only for migrate-json-to-mongo.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');

function filePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

function read(name, fallback) {
  const p = filePath(name);
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

/** @deprecated Use MongoDB repos */
export const db = {
  getUsers: () => read('users', []),
  getProgress: () => read('progress', []),
  getNotifications: () => read('notifications', {}),
  getPushTokens: () => read('push-tokens', {}),
  getSubscriptions: () => read('subscriptions', {}),
  getChatHistory: () => read('chats', {}),
};
