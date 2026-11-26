import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDate, parseISODate, toISODate } from '../lib/dates';
import { usePalette } from '../lib/theme';

/** A calendar-day picker that stores its value as "YYYY-MM-DD". */
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
}) {
  const c = usePalette();

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.row}>
        <Text style={[styles.label, { color: c.text }]}>{label}</Text>
        <DateTimePicker
          value={parseISODate(value)}
          mode="date"
          display="compact"
          accentColor={c.primary}
          onValueChange={(_, date) => onChange(toISODate(date))}
        />
      </View>
    );
  }

  if (Platform.OS === 'android') {
    return (
      <Pressable
        style={styles.row}
        accessibilityRole="button"
        onPress={() =>
          DateTimePickerAndroid.open({
            value: parseISODate(value),
            mode: 'date',
            onValueChange: (_, date) => onChange(toISODate(date)),
          })
        }
      >
        <Text style={[styles.label, { color: c.text }]}>{label}</Text>
        <Text style={[styles.value, { color: c.primary }]}>{formatDate(value)}</Text>
      </Pressable>
    );
  }

  // Web fallback (not a target platform, but keeps the screen usable in a browser).
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: c.text }]}>{label}</Text>
      <TextInput
        defaultValue={value}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={c.textMuted}
        style={[styles.value, { color: c.text }]}
        onChangeText={(text) => {
          const v = text.trim();
          if (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseISODate(v).getTime())) onChange(v);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  label: { fontSize: 16 },
  value: { fontSize: 16, fontWeight: '500' },
});
