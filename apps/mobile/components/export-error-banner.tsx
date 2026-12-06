import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { BentoCard } from '@/components/ui/bento-card';
import { useTheme } from '@/lib/theme-context';

/** Banner error inline yang dapat ditutup (accessibilityRole="alert"). */
export function ExportErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  const { theme } = useTheme();

  return (
    <BentoCard
      variant="danger"
      elevated={0}
      accessibilityRole="alert"
      style={styles.card}
    >
      <View style={styles.row}>
        <Text
          style={[
            theme.typography.body,
            styles.text,
            { color: theme.colors.dangerInk },
          ]}
        >
          {message}
        </Text>
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Tutup pesan error"
          hitSlop={4}
          style={styles.close}
        >
          <MaterialIcons name="close" size={18} color={theme.colors.dangerInk} />
        </Pressable>
      </View>
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    padding: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  text: {
    flex: 1,
  },
  close: {
    width: 44,
    height: 44,
    marginTop: -10,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
