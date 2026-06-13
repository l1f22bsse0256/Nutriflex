import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { NotificationPrefs } from './api';

const CHANNEL_ID = 'nutriflex-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function parseTime(hhmm: string | undefined, fallbackHour: number, fallbackMinute: number) {
  const raw = (hhmm || '').trim();
  const m = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { hour: fallbackHour, minute: fallbackMinute };
  return { hour: Math.min(23, Number(m[1])), minute: Math.min(59, Number(m[2])) };
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'NutriFlex reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureAndroidChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted || asked.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function cancelNutriflexReminders() {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ours = scheduled.filter((n) => n.identifier.startsWith('nf-'));
  await Promise.all(ours.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

async function scheduleDaily(
  id: string,
  title: string,
  body: string,
  hour: number,
  minute: number,
) {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });
}

async function scheduleWeekly(
  id: string,
  title: string,
  body: string,
  weekday: number,
  hour: number,
  minute: number,
) {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });
}

/** Apply user prefs as on-device scheduled reminders (DTS push module demo). */
export async function applyNotificationPrefs(prefs: NotificationPrefs) {
  if (Platform.OS === 'web') return;
  const ok = await requestNotificationPermission();
  if (!ok) return;

  await cancelNutriflexReminders();

  const morning = parseTime(prefs.morningTime, 7, 0);
  const evening = parseTime(prefs.eveningTime, 18, 0);

  if (prefs.workout) {
    await scheduleDaily(
      'nf-workout',
      'Workout reminder',
      'Time for your NutriFlex workout — open Workout Plan and start today’s session.',
      morning.hour,
      morning.minute,
    );
  }

  if (prefs.meal) {
    await scheduleDaily(
      'nf-meal',
      'Meal reminder',
      'Check your diet plan — log breakfast, lunch, or dinner for today.',
      12,
      30,
    );
  }

  if (prefs.progress) {
    await scheduleWeekly(
      'nf-progress',
      'Weekly progress check',
      'Log your weight in Track Progress and review your goal forecast.',
      1,
      evening.hour,
      evening.minute,
    );
  }

  if (prefs.ai) {
    await scheduleDaily(
      'nf-ai',
      'AI fitness tip',
      'Ask the NutriFlex AI coach for a meal or training tip today.',
      evening.hour,
      evening.minute,
    );
  }
}
