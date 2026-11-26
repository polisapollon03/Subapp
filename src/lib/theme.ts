import { useColorScheme } from 'react-native';

const light = {
  background: '#F6F7F9',
  card: '#FFFFFF',
  text: '#111827',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  primary: '#4F46E5',
  primaryText: '#FFFFFF',
  chip: '#EEF0F3',
  danger: '#DC2626',
  warning: '#B45309',
  warningBg: '#FEF3C7',
};

const dark: typeof light = {
  background: '#0B0D12',
  card: '#161A22',
  text: '#F3F4F6',
  textMuted: '#9CA3AF',
  border: '#262B36',
  primary: '#818CF8',
  primaryText: '#0B0D12',
  chip: '#1F2430',
  danger: '#F87171',
  warning: '#FBBF24',
  warningBg: '#3A2A08',
};

export type Palette = typeof light;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
