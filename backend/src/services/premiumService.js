import { getSubscription, isPremiumActive } from './subscriptionsRepo.js';
import { getChatUsageToday } from './chatDailyUsageRepo.js';

export const FREE_CHAT_DAILY_LIMIT = 5;

export const FREE_FEATURES = [
  'Basic nutrition calculations',
  'Basic workout plans',
  'Limited AI chat usage (5 messages/day)',
  'Basic progress tracking',
];

export const PREMIUM_FEATURES = [
  'Advanced AI diet plans',
  'Fully personalized meal plans',
  'Country-specific meal plans',
  'Allergy-aware meal plans',
  'Budget-based meal plans',
  'Unlimited AI nutrition chat',
  'Advanced workout recommendations',
  'Workout + Diet integrated plans',
  'Detailed analytics and insights',
  'Priority AI processing',
  'Future premium features support',
];

export async function getPremiumStatus(userId) {
  const subscription = await getSubscription(userId);
  return {
    isPremium: isPremiumActive(subscription),
    subscription,
  };
}

export function countTodayUserMessages(messages) {
  const today = new Date().toISOString().slice(0, 10);
  return (messages || []).filter(
    (m) => m.role === 'user' && String(m.date || m.createdAt || '').slice(0, 10) === today,
  ).length;
}

export function countTodayUserMessagesFromHistory(history) {
  const today = new Date().toISOString().slice(0, 10);
  let count = 0;
  for (const msg of history || []) {
    if (msg.role !== 'user') continue;
    count += 1;
  }
  // History lacks per-message dates — count all user messages in stored slice as proxy
  // For daily limit, persist count in chat metadata or count only today's session
  return count;
}

/** Count user messages sent today using optional dated history entries */
export function countUserMessagesToday(history) {
  const today = new Date().toISOString().slice(0, 10);
  let count = 0;
  for (const msg of history || []) {
    if (msg.role !== 'user') continue;
    if (msg.date && String(msg.date).slice(0, 10) !== today) continue;
    if (!msg.date) {
      // legacy undated messages — treat as today only if total user msgs <= limit check window
      count += 1;
      continue;
    }
    count += 1;
  }
  return count;
}

export async function assertChatAllowed(userId) {
  const { isPremium } = await getPremiumStatus(userId);
  if (isPremium) {
    return { allowed: true, isPremium: true, limit: null, used: 0 };
  }

  const used = await getChatUsageToday(userId);
  if (used >= FREE_CHAT_DAILY_LIMIT) {
    const err = new Error(
      `Free plan limit reached (${FREE_CHAT_DAILY_LIMIT} AI messages/day). Upgrade to Premium for unlimited chat.`,
    );
    err.status = 403;
    err.code = 'CHAT_LIMIT';
    err.limit = FREE_CHAT_DAILY_LIMIT;
    err.used = used;
    throw err;
  }

  return { allowed: true, isPremium: false, limit: FREE_CHAT_DAILY_LIMIT, used };
}

export async function assertPremiumFeature(userId, featureLabel) {
  const { isPremium } = await getPremiumStatus(userId);
  if (!isPremium) {
    const err = new Error(`${featureLabel} requires NutriFlex Premium`);
    err.status = 403;
    err.code = 'PREMIUM_REQUIRED';
    throw err;
  }
  return true;
}
