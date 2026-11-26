import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../lib/currency';
import { daysBetween, formatDate, relativeLabel, today } from '../lib/dates';
import { usePalette } from '../lib/theme';
import type { Subscription } from '../lib/types';
import { Avatar } from './ui';

const CYCLE_SHORT = { weekly: '/wk', monthly: '/mo', yearly: '/yr' } as const;

export function SubscriptionRow({ sub, currency }: { sub: Subscription; currency: string }) {
  const c = usePalette();
  const archived = sub.status === 'archived';
  const soon = !archived && daysBetween(today(), sub.nextRenewal) <= 1;

  return (
    <Pressable
      onPress={() => router.push(`/sub/${sub.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${sub.name}, ${formatMoney(sub.price, currency)} ${sub.cycle}`}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.85 : archived ? 0.6 : 1 },
      ]}
    >
      <Avatar name={sub.name} color={sub.color} />
      <View style={styles.middle}>
        <View style={styles.titleLine}>
          <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
            {sub.name}
          </Text>
          {sub.isTrial && !archived && (
            <View style={[styles.badge, { backgroundColor: c.warningBg }]}>
              <Text style={[styles.badgeText, { color: c.warning }]}>TRIAL</Text>
            </View>
          )}
        </View>
        <Text style={[styles.meta, { color: c.textMuted }]} numberOfLines={1}>
          {archived
            ? `${sub.category} · Archived`
            : `${sub.category} · ${sub.isTrial ? 'Trial ends' : 'Renews'} ${formatDate(sub.nextRenewal)}`}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.price, { color: c.text }]}>
          {formatMoney(sub.price, currency)}
          <Text style={[styles.cycle, { color: c.textMuted }]}>{CYCLE_SHORT[sub.cycle]}</Text>
        </Text>
        {!archived && (
          <Text style={[styles.when, { color: soon ? c.warning : c.textMuted }]}>
            {relativeLabel(sub.nextRenewal)}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  middle: { flex: 1, marginHorizontal: 12 },
  titleLine: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  badge: { marginLeft: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  meta: { fontSize: 13, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  price: { fontSize: 16, fontWeight: '600' },
  cycle: { fontSize: 12, fontWeight: '400' },
  when: { fontSize: 12, marginTop: 2 },
});
