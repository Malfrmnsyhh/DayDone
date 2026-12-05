import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { useTheme } from '@/lib/theme-context';

export interface ScreenStateProps {
  /** `loading` menampilkan spinner; `notFound` dan `error` menampilkan kartu. */
  variant: 'loading' | 'notFound' | 'error';
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * State layar penuh untuk memuat, tidak ditemukan, dan gagal memuat.
 *
 * Dipakai bersama oleh layar detail dan ubah logbook supaya ketiga state itu
 * tidak ditulis dua kali dengan gaya yang bisa berbeda.
 */
export function ScreenState({
  variant,
  title,
  message,
  actionLabel,
  onAction,
}: ScreenStateProps) {
  const { theme } = useTheme();

  if (variant === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Text style={[theme.typography.body, { color: theme.colors.muted }]}>
          {message}
        </Text>
      </View>
    );
  }

  const isError = variant === 'error';
  const ink = isError ? theme.colors.dangerInk : theme.colors.primary;

  return (
    <View style={styles.container}>
      <BentoCard variant={isError ? 'danger' : 'white'} rounded="hero">
        {title ? (
          <Text style={[theme.typography.title, { color: ink }]}>{title}</Text>
        ) : null}
        <Text
          style={[theme.typography.body, { color: ink, marginTop: 8 }]}
        >
          {message}
        </Text>
        {actionLabel && onAction ? (
          <PillButton
            label={actionLabel}
            variant={isError ? 'danger' : 'dark'}
            onPress={onAction}
            accessibilityLabel={actionLabel}
            style={styles.action}
          />
        ) : null}
      </BentoCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  action: {
    marginTop: 14,
  },
});
