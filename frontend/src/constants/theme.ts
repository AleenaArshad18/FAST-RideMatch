/**
 * FAST RideMatch shared colour system.
 * Warm cream surfaces, copper actions, blue secondary accents and red emergency states.
 */
import '@/global.css';
import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#2B2925',
    background: '#FFFAE2',
    backgroundElement: '#FFFDF3',
    backgroundSelected: '#F1E7C9',
    textSecondary: '#756B60',
  },
  dark: {
    // Keep the same approved brand palette across device appearance settings.
    text: '#2B2925',
    background: '#FFFAE2',
    backgroundElement: '#FFFDF3',
    backgroundSelected: '#F1E7C9',
    textSecondary: '#756B60',
  },
} as const;

export const BrandColors = {
  cream: '#FFFAE2',
  copper: '#BA3801',
  blue: '#4A69B3',
  emergency: '#A12E2E',
  card: '#FFFDF3',
  border: '#E8DDBE',
  muted: '#756B60',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
