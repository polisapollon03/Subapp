export type BillingCycle = 'weekly' | 'monthly' | 'yearly';

export const CATEGORIES = [
  'Streaming',
  'Music',
  'Software',
  'Gaming',
  'News',
  'Fitness',
  'Cloud',
  'Utilities',
  'Other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const COLORS = [
  '#4F46E5', // indigo
  '#0EA5E9', // sky
  '#10B981', // emerald
  '#F59E0B', // amber
  '#EF4444', // red
  '#EC4899', // pink
  '#8B5CF6', // violet
  '#64748B', // slate
] as const;

export type SubStatus = 'active' | 'archived';

export interface Subscription {
  id: string;
  name: string;
  price: number;
  cycle: BillingCycle;
  /** Next renewal date (YYYY-MM-DD, local). For a free trial, this is the day the trial ends and the first charge happens. */
  nextRenewal: string;
  /** Day of month the subscription renews on; keeps monthly/yearly dates from drifting after short months. */
  anchorDay: number;
  category: Category;
  color: string;
  isTrial: boolean;
  note?: string;
  url?: string;
  status: SubStatus;
  createdAt: string;
}

export interface Settings {
  currency: string;
}

export const DEFAULT_SETTINGS: Settings = { currency: 'USD' };
