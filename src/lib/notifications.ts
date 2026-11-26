import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { formatMoney } from './currency';
import { addCycle, addDays, parseISODate } from './dates';
import type { Subscription } from './types';

const CHANNEL_ID = 'renewal-reminders';
const REMINDER_HOUR = 9; // 09:00 local time, the day before
// iOS keeps at most 64 pending local notifications per app.
const MAX_PENDING = 60;
const OCCURRENCES_PER_SUB = 3;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Renewal reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function hasPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

export async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

interface PlannedReminder {
  at: Date;
  title: string;
  body: string;
}

function planReminders(subs: Subscription[], currency: string, now: Date): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  for (const sub of subs) {
    if (sub.status !== 'active') continue;
    let renewal = sub.nextRenewal;
    for (let i = 0; i < OCCURRENCES_PER_SUB; i++) {
      const at = parseISODate(addDays(renewal, -1));
      at.setHours(REMINDER_HOUR, 0, 0, 0);
      if (at > now) {
        const price = formatMoney(sub.price, currency);
        const trialEnding = sub.isTrial && i === 0;
        planned.push({
          at,
          title: trialEnding ? `${sub.name} trial ends tomorrow` : `${sub.name} renews tomorrow`,
          body: trialEnding
            ? `Cancel today if you don't want to be charged ${price}.`
            : `You'll be charged ${price}.`,
        });
      }
      renewal = addCycle(renewal, sub.cycle, sub.anchorDay);
    }
  }
  planned.sort((a, b) => a.at.getTime() - b.at.getTime());
  return planned.slice(0, MAX_PENDING);
}

/**
 * Replaces every scheduled reminder with a fresh set built from the current data.
 * Called whenever subscriptions change and when the app comes to the foreground,
 * so reminders always match what's stored.
 */
export async function rescheduleAll(subs: Subscription[], currency: string): Promise<void> {
  if (!(await hasPermission())) return;
  await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of planReminders(subs, currency, new Date())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: r.at,
        channelId: CHANNEL_ID,
      },
    });
  }
}
