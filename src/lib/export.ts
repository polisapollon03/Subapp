import { Share } from 'react-native';
import type { Settings, Subscription } from './types';

function csvCell(value: unknown): string {
  const s = value === undefined || value === null ? '' : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(subs: Subscription[], currency: string): string {
  const header = [
    'name',
    'price',
    'currency',
    'cycle',
    'next_renewal',
    'category',
    'free_trial',
    'status',
    'note',
    'url',
  ];
  const rows = subs.map((s) =>
    [s.name, s.price, currency, s.cycle, s.nextRenewal, s.category, s.isTrial, s.status, s.note, s.url]
      .map(csvCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function toJSON(subs: Subscription[], settings: Settings): string {
  return JSON.stringify(
    { app: 'SubTrack', version: 1, exportedAt: new Date().toISOString(), settings, subscriptions: subs },
    null,
    2,
  );
}

/** Opens the system share sheet so the user can save the text to Files, email it, etc. */
export async function shareText(title: string, text: string): Promise<void> {
  await Share.share({ title, message: text });
}
