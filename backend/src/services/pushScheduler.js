import cron from 'node-cron';
import { DEFAULT_PREFS, listAllPrefs, markCloudPushSent } from './notificationsRepo.js';
import { listAllTokens } from './pushTokensRepo.js';
import { sendCloudPushToUser } from './cloudPush.js';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function nowHm() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function weekdayMon1() {
  const d = new Date().getDay();
  return d === 0 ? 7 : d;
}

function alreadySent(prefs, key) {
  return prefs.lastCloudPush?.[key] === todayKey();
}

async function tickCloudReminders() {
  const [allPrefs, tokensByUser] = await Promise.all([listAllPrefs(), listAllTokens()]);
  const hm = nowHm();
  const dow = weekdayMon1();

  for (const { userId, prefs: rawPrefs } of allPrefs) {
    if (!tokensByUser[userId]?.length) continue;
    const prefs = { ...DEFAULT_PREFS, ...rawPrefs };

    if (prefs.workout && prefs.morningTime === hm && !alreadySent(prefs, 'workout')) {
      await sendCloudPushToUser(userId, {
        title: 'Workout reminder',
        body: 'Your NutriFlex cloud reminder — open Workout Plan and train today.',
        data: { screen: 'workout-plan' },
      });
      await markCloudPushSent(userId, 'workout');
    }

    if (prefs.meal && hm === '12:30' && !alreadySent(prefs, 'meal')) {
      await sendCloudPushToUser(userId, {
        title: 'Meal reminder',
        body: 'Check your 7-day diet plan and today’s country meals.',
        data: { screen: 'diet-plan' },
      });
      await markCloudPushSent(userId, 'meal');
    }

    if (prefs.progress && dow === 1 && prefs.eveningTime === hm && !alreadySent(prefs, 'progress')) {
      await sendCloudPushToUser(userId, {
        title: 'Weekly progress',
        body: 'Log your weight in Track Progress and review your goal forecast.',
        data: { screen: 'progress' },
      });
      await markCloudPushSent(userId, 'progress');
    }

    if (prefs.ai && prefs.eveningTime === hm && !alreadySent(prefs, 'ai')) {
      await sendCloudPushToUser(userId, {
        title: 'AI fitness tip',
        body: 'Ask the NutriFlex AI coach for a personalized tip tonight.',
        data: { screen: 'chat' },
      });
      await markCloudPushSent(userId, 'ai');
    }
  }
}

export function startPushScheduler() {
  cron.schedule('* * * * *', () => {
    tickCloudReminders().catch((e) => console.warn('Cloud push tick:', e.message));
  });
  console.log('FCM cloud scheduler: active (checks every minute)');
}
