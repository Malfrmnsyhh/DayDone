import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { DriveStatus } from '@daydone/shared';

import { getDriveStatusInfo, type DriveStatusTone } from '@/lib/drive-status';
import { useTheme } from '@/lib/theme-context';

export interface DriveBadgeProps {
  status?: DriveStatus;
  /** Teks pengganti bila ingin label kustom (default dari getDriveStatusInfo). */
  label?: string;
  style?: ViewStyle;
}

/**
 * Pill status koneksi Google Drive.
 *
 * Label dan nada warna diambil dari `getDriveStatusInfo` supaya teks status
 * mobile tidak bercabang dari banner dan layar Akun.
 */
export function DriveBadge({ status, label, style }: DriveBadgeProps) {
  const { theme } = useTheme();
  const info = getDriveStatusInfo(status);

  const toneColors: Record<DriveStatusTone, { bg: string; ink: string }> = {
    connected: {
      bg: theme.colors.successBg,
      ink: theme.colors.successInk,
    },
    warning: {
      bg: theme.colors.warningBg,
      ink: theme.colors.warningInk,
    },
    neutral: {
      bg: theme.colors.surfaceSubtle,
      ink: theme.colors.secondary,
    },
  };

  const { bg, ink } = toneColors[info.tone];

  return (
    <View
      // Status dibaca sebagai satu kesatuan oleh screen reader.
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Status Google Drive: ${label ?? info.badgeLabel}`}
      style={[
        styles.pill,
        {
          backgroundColor: bg,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing[3],
          paddingVertical: theme.spacing[1],
        },
        style,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: ink }]} />
      <Text
        style={[theme.typography.caption, { color: ink }]}
        numberOfLines={1}
      >
        {label ?? info.badgeLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
