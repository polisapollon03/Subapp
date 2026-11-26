import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SubscriptionRow } from '../../components/SubscriptionRow';
import { Button, Card, SectionTitle } from '../../components/ui';
import { CURRENCIES } from '../../lib/currency';
import { shareText, toCSV, toJSON } from '../../lib/export';
import { hasPermission, requestPermission } from '../../lib/notifications';
import { useStore } from '../../lib/store';
import { usePalette } from '../../lib/theme';

export default function SettingsScreen() {
  const c = usePalette();
  const { subscriptions, settings, setCurrency, refreshReminders } = useStore();
  const [showCurrencies, setShowCurrencies] = useState(false);
  const [notifOn, setNotifOn] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      hasPermission().then(setNotifOn);
    }, []),
  );

  const archived = subscriptions
    .filter((s) => s.status === 'archived')
    .sort((a, b) => a.name.localeCompare(b.name));
  const current = CURRENCIES.find((cur) => cur.code === settings.currency);

  async function enableNotifications() {
    const granted = await requestPermission();
    setNotifOn(granted);
    if (granted) {
      refreshReminders();
    } else {
      Alert.alert(
        'Notifications are off',
        'Allow notifications for SubTrack in your phone settings to get renewal reminders.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ],
      );
    }
  }

  async function exportAs(kind: 'json' | 'csv') {
    if (subscriptions.length === 0) {
      Alert.alert('Nothing to export', 'Add a subscription first.');
      return;
    }
    try {
      if (kind === 'json') await shareText('SubTrack backup', toJSON(subscriptions, settings));
      else await shareText('SubTrack subscriptions', toCSV(subscriptions, settings.currency));
    } catch (e) {
      Alert.alert('Export failed', String(e));
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={styles.content}
    >
      <SectionTitle>Reminders</SectionTitle>
      <Card>
        <Text style={[styles.label, { color: c.text }]}>Renewal reminders</Text>
        <Text style={[styles.help, { color: c.textMuted }]}>
          {notifOn === null
            ? 'Checking…'
            : notifOn
              ? 'On. You get a notification at 9:00 the day before each renewal or trial end.'
              : 'Off. Turn them on to get a notification the day before each renewal.'}
        </Text>
        {notifOn === false && Platform.OS !== 'web' && (
          <Button title="Turn on reminders" onPress={enableNotifications} />
        )}
      </Card>

      <SectionTitle>Currency</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        <Pressable
          onPress={() => setShowCurrencies((v) => !v)}
          style={styles.row}
          accessibilityRole="button"
        >
          <Text style={[styles.label, { color: c.text }]}>Display currency</Text>
          <Text style={[styles.value, { color: c.textMuted }]}>
            {current ? `${current.code} (${current.symbol})` : settings.currency} {showCurrencies ? '▴' : '▾'}
          </Text>
        </Pressable>
        {showCurrencies &&
          CURRENCIES.map((cur) => (
            <Pressable
              key={cur.code}
              onPress={() => {
                setCurrency(cur.code);
                setShowCurrencies(false);
              }}
              style={[styles.row, { borderTopColor: c.border, borderTopWidth: StyleSheet.hairlineWidth }]}
              accessibilityRole="button"
              accessibilityState={{ selected: cur.code === settings.currency }}
            >
              <Text style={{ color: c.text, fontSize: 15 }}>
                {cur.name} <Text style={{ color: c.textMuted }}>({cur.code})</Text>
              </Text>
              {cur.code === settings.currency && <Text style={{ color: c.primary, fontSize: 16 }}>✓</Text>}
            </Pressable>
          ))}
      </Card>
      <Text style={[styles.footnote, { color: c.textMuted }]}>
        Prices are shown in this currency. Amounts are not converted.
      </Text>

      <SectionTitle>Backup</SectionTitle>
      <Card>
        <Text style={[styles.help, { color: c.textMuted, marginTop: 0 }]}>
          Your data is stored only on this phone. Export a copy to keep it safe or open it in a spreadsheet.
        </Text>
        <Button title="Export backup (JSON)" variant="secondary" onPress={() => exportAs('json')} />
        <Button title="Export spreadsheet (CSV)" variant="secondary" onPress={() => exportAs('csv')} />
      </Card>

      <SectionTitle>Archived ({archived.length})</SectionTitle>
      {archived.length === 0 ? (
        <Text style={[styles.footnote, { color: c.textMuted, marginTop: 0 }]}>
          Subscriptions you cancel or pause can be archived. They stay here without reminders.
        </Text>
      ) : (
        archived.map((s) => <SubscriptionRow key={s.id} sub={s} currency={settings.currency} />)
      )}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  label: { fontSize: 16, fontWeight: '600' },
  value: { fontSize: 15 },
  help: { fontSize: 14, marginTop: 4, lineHeight: 20 },
  footnote: { fontSize: 13, marginTop: 6, marginHorizontal: 4 },
});
