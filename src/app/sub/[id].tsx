import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DateField } from '../../components/DateField';
import { Avatar, Button, Card, Chip, SectionTitle } from '../../components/ui';
import { CURRENCIES, parsePrice } from '../../lib/currency';
import { addCycle, parseISODate, today } from '../../lib/dates';
import { requestPermission } from '../../lib/notifications';
import { newId, useStore } from '../../lib/store';
import { usePalette } from '../../lib/theme';
import { CATEGORIES, COLORS, type BillingCycle, type Category, type Subscription } from '../../lib/types';

const CYCLES: { value: BillingCycle; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

function normalizeUrl(input: string): string | undefined {
  const s = input.trim();
  if (!s) return undefined;
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

export default function EditSubscriptionScreen() {
  const c = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { subscriptions, settings, upsert, remove, setStatus, refreshReminders } = useStore();
  const existing = subscriptions.find((s) => s.id === id);
  const isNew = !existing;

  const [name, setName] = useState(existing?.name ?? '');
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [cycle, setCycle] = useState<BillingCycle>(existing?.cycle ?? 'monthly');
  const [nextRenewal, setNextRenewal] = useState(
    existing?.nextRenewal ?? addCycle(today(), 'monthly', parseISODate(today()).getDate()),
  );
  const [category, setCategory] = useState<Category>(existing?.category ?? 'Streaming');
  const [color, setColor] = useState<string>(existing?.color ?? COLORS[0]);
  const [isTrial, setIsTrial] = useState(existing?.isTrial ?? false);
  const [note, setNote] = useState(existing?.note ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [showErrors, setShowErrors] = useState(false);

  const symbol = CURRENCIES.find((cur) => cur.code === settings.currency)?.symbol ?? settings.currency;
  const parsedPrice = parsePrice(price);
  const nameError = !name.trim() ? 'Enter a name' : null;
  const priceError = Number.isNaN(parsedPrice) ? 'Enter a price like 9.99' : null;

  async function save() {
    if (nameError || priceError) {
      setShowErrors(true);
      return;
    }
    const sub: Subscription = {
      id: existing?.id ?? newId(),
      name: name.trim(),
      price: parsedPrice,
      cycle,
      nextRenewal,
      anchorDay: parseISODate(nextRenewal).getDate(),
      category,
      color,
      isTrial,
      note: note.trim() || undefined,
      url: normalizeUrl(url),
      status: existing?.status ?? 'active',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    upsert(sub);
    close();
    // Ask for notification permission the first time someone saves a subscription.
    if (isNew && Platform.OS !== 'web') {
      const granted = await requestPermission();
      if (granted) refreshReminders();
    }
  }

  function confirmDelete() {
    if (!existing) return;
    Alert.alert('Delete subscription?', `"${existing.name}" will be removed permanently.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          close();
          remove(existing.id);
        },
      },
    ]);
  }

  function toggleArchive() {
    if (!existing) return;
    setStatus(existing.id, existing.status === 'active' ? 'archived' : 'active');
    close();
  }

  // Opened from a link with no screen behind it? Go to the list instead of back.
  function close() {
    if (router.canGoBack()) close();
    else router.replace('/');
  }

  const inputStyle = [styles.input, { color: c.text, backgroundColor: c.chip }];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{
          title: isNew ? 'New subscription' : 'Edit subscription',
          headerRight: () => (
            <Pressable onPress={save} accessibilityRole="button" hitSlop={10} style={{ paddingHorizontal: 8 }}>
              <Text style={{ color: c.primary, fontSize: 17, fontWeight: '600' }}>Save</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <Avatar name={name || '?'} color={color} size={64} />
        </View>

        <Card>
          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Netflix"
            placeholderTextColor={c.textMuted}
            style={inputStyle}
            autoFocus={isNew}
            returnKeyType="next"
          />
          {showErrors && nameError && <Text style={[styles.error, { color: c.danger }]}>{nameError}</Text>}

          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Price ({symbol})</Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            placeholder="9.99"
            placeholderTextColor={c.textMuted}
            keyboardType="decimal-pad"
            style={inputStyle}
          />
          {showErrors && priceError && <Text style={[styles.error, { color: c.danger }]}>{priceError}</Text>}

          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Billing cycle</Text>
          <View style={styles.wrap}>
            {CYCLES.map((cy) => (
              <Chip key={cy.value} label={cy.label} selected={cycle === cy.value} onPress={() => setCycle(cy.value)} />
            ))}
          </View>
        </Card>

        <SectionTitle>Renewal</SectionTitle>
        <Card>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, { color: c.text }]}>Free trial</Text>
              <Text style={[styles.help, { color: c.textMuted }]}>
                Get a reminder the day before the trial ends, so you can cancel in time.
              </Text>
            </View>
            <Switch value={isTrial} onValueChange={setIsTrial} trackColor={{ true: c.primary }} />
          </View>
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <DateField
            label={isTrial ? 'Trial ends' : 'Next renewal'}
            value={nextRenewal}
            onChange={setNextRenewal}
          />
          <Text style={[styles.help, { color: c.textMuted }]}>
            Reminder at 9:00 the day before. After it renews, the date moves forward automatically.
          </Text>
        </Card>

        <SectionTitle>Category</SectionTitle>
        <View style={styles.wrap}>
          {CATEGORIES.map((cat) => (
            <Chip key={cat} label={cat} selected={category === cat} onPress={() => setCategory(cat)} />
          ))}
        </View>

        <SectionTitle>Color</SectionTitle>
        <View style={styles.wrap}>
          {COLORS.map((col) => (
            <Pressable
              key={col}
              onPress={() => setColor(col)}
              accessibilityRole="button"
              accessibilityLabel={`Color ${col}`}
              accessibilityState={{ selected: color === col }}
              style={[
                styles.swatch,
                { backgroundColor: col, borderColor: color === col ? c.text : 'transparent' },
              ]}
            />
          ))}
        </View>

        <SectionTitle>Notes</SectionTitle>
        <Card>
          <Text style={[styles.fieldLabel, { color: c.textMuted, marginTop: 0 }]}>Cancellation link</Text>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="https://…"
            placeholderTextColor={c.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={inputStyle}
          />
          {normalizeUrl(url) && (
            <Pressable onPress={() => Linking.openURL(normalizeUrl(url)!)} accessibilityRole="link">
              <Text style={[styles.link, { color: c.primary }]}>Open link ↗</Text>
            </Pressable>
          )}
          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Note</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Shared account, family plan…"
            placeholderTextColor={c.textMuted}
            multiline
            style={[inputStyle, styles.multiline]}
          />
        </Card>

        <Button title="Save" onPress={save} />
        {existing && (
          <>
            <Button
              title={existing.status === 'active' ? 'Archive (stop reminders)' : 'Restore to active'}
              variant="secondary"
              onPress={toggleArchive}
            />
            <Button title="Delete" variant="danger" onPress={confirmDelete} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48 },
  preview: { alignItems: 'center', marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: { fontSize: 16, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { fontSize: 13, marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  switchLabel: { fontSize: 16 },
  help: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 12 },
  swatch: { width: 36, height: 36, borderRadius: 18, marginRight: 10, marginBottom: 10, borderWidth: 3 },
  link: { fontSize: 14, fontWeight: '600', marginTop: 8 },
});
