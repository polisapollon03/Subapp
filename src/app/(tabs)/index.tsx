import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SubscriptionRow } from '../../components/SubscriptionRow';
import { Button, Chip } from '../../components/ui';
import { useStore } from '../../lib/store';
import { usePalette } from '../../lib/theme';
import { CATEGORIES, type Category } from '../../lib/types';

export default function UpcomingScreen() {
  const c = usePalette();
  const { loaded, subscriptions, settings } = useStore();
  const [filter, setFilter] = useState<Category | 'All'>('All');

  const active = useMemo(
    () =>
      subscriptions
        .filter((s) => s.status === 'active')
        .sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal) || a.name.localeCompare(b.name)),
    [subscriptions],
  );
  // Only offer filters for categories that are actually in use.
  const usedCategories = useMemo(
    () => CATEGORIES.filter((cat) => active.some((s) => s.category === cat)),
    [active],
  );
  const effectiveFilter = filter !== 'All' && !usedCategories.includes(filter) ? 'All' : filter;
  const visible = effectiveFilter === 'All' ? active : active.filter((s) => s.category === effectiveFilter);

  if (!loaded) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <FlatList
        data={visible}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <SubscriptionRow sub={item} currency={settings.currency} />}
        ListHeaderComponent={
          usedCategories.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
              {(['All', ...usedCategories] as const).map((cat) => (
                <Chip key={cat} label={cat} selected={effectiveFilter === cat} onPress={() => setFilter(cat)} />
              ))}
            </ScrollView>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: c.text }]}>No subscriptions yet</Text>
            <Text style={[styles.emptyText, { color: c.textMuted }]}>
              Add the services you pay for and SubTrack will remind you the day before each renewal.
            </Text>
            <Button title="Add your first subscription" onPress={() => router.push('/sub/new')} />
          </View>
        }
      />
      {active.length > 0 && (
        <Pressable
          onPress={() => router.push('/sub/new')}
          accessibilityRole="button"
          accessibilityLabel="Add subscription"
          style={({ pressed }) => [styles.fab, { backgroundColor: c.primary, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={[styles.fabText, { color: c.primaryText }]}>+</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 100 },
  filters: { marginBottom: 8 },
  empty: { paddingTop: 80, paddingHorizontal: 12, alignItems: 'stretch' },
  emptyTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  emptyText: { fontSize: 15, textAlign: 'center', marginTop: 8, marginBottom: 12, lineHeight: 21 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { fontSize: 30, lineHeight: 34, fontWeight: '400' },
});
