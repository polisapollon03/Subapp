import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { rollForward, today } from './dates';
import { rescheduleAll } from './notifications';
import { loadSettings, loadSubscriptions, saveSettings, saveSubscriptions } from './storage';
import { DEFAULT_SETTINGS, type Settings, type Subscription } from './types';

interface Store {
  loaded: boolean;
  subscriptions: Subscription[];
  settings: Settings;
  upsert: (sub: Subscription) => void;
  remove: (id: string) => void;
  setStatus: (id: string, status: Subscription['status']) => void;
  setCurrency: (currency: string) => void;
  /** Re-sync reminders, e.g. right after the user grants notification permission. */
  refreshReminders: () => void;
}

const StoreContext = createContext<Store | null>(null);

/** Advances every renewal date that has passed; a trial that has ended becomes a regular subscription. */
function rollAllForward(subs: Subscription[]): Subscription[] {
  const t = today();
  let changed = false;
  const next = subs.map((s) => {
    if (s.nextRenewal >= t) return s;
    changed = true;
    return { ...s, nextRenewal: rollForward(s.nextRenewal, s.cycle, s.anchorDay, t), isTrial: false };
  });
  return changed ? next : subs;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [reminderTick, setReminderTick] = useState(0);

  useEffect(() => {
    (async () => {
      const [subs, s] = await Promise.all([loadSubscriptions(), loadSettings()]);
      setSubscriptions(rollAllForward(subs));
      setSettings(s);
      setLoaded(true);
    })();
  }, []);

  // Roll dates forward and refresh reminders whenever the app returns to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setSubscriptions((prev) => rollAllForward(prev));
        setReminderTick((n) => n + 1);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveSubscriptions(subscriptions).catch((e) => console.warn('Failed to save subscriptions', e));
  }, [loaded, subscriptions]);

  useEffect(() => {
    if (!loaded) return;
    saveSettings(settings).catch((e) => console.warn('Failed to save settings', e));
  }, [loaded, settings]);

  useEffect(() => {
    if (!loaded) return;
    rescheduleAll(subscriptions, settings.currency).catch((e) =>
      console.warn('Failed to schedule reminders', e),
    );
  }, [loaded, subscriptions, settings.currency, reminderTick]);

  const upsert = useCallback((sub: Subscription) => {
    setSubscriptions((prev) => {
      const i = prev.findIndex((s) => s.id === sub.id);
      const [rolled] = rollAllForward([sub]);
      if (i === -1) return [...prev, rolled];
      const copy = prev.slice();
      copy[i] = rolled;
      return copy;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const setStatus = useCallback((id: string, status: Subscription['status']) => {
    setSubscriptions((prev) => rollAllForward(prev.map((s) => (s.id === id ? { ...s, status } : s))));
  }, []);

  const setCurrency = useCallback((currency: string) => {
    setSettings((prev) => ({ ...prev, currency }));
  }, []);

  const refreshReminders = useCallback(() => setReminderTick((n) => n + 1), []);

  const value = useMemo<Store>(
    () => ({
      loaded,
      subscriptions,
      settings,
      upsert,
      remove,
      setStatus,
      setCurrency,
      refreshReminders,
    }),
    [loaded, subscriptions, settings, upsert, remove, setStatus, setCurrency, refreshReminders],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
