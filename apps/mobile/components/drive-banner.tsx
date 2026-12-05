import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { BentoCard } from '@/components/ui/bento-card';
import { DriveBadge } from '@/components/ui/drive-badge';
import { PillButton } from '@/components/ui/pill-button';
import { useAuth } from '@/lib/auth-store';
import { getDriveStatusInfo, shouldShowDriveBanner } from '@/lib/drive-status';
import { useTheme } from '@/lib/theme-context';

export interface DriveReconnectBannerProps {
  /** Dipanggil opsional setelah rekoneksi berhasil (mis. menampilkan feedback ringan). */
  onReconnected?: () => void;
}

/**
 * Banner peringatan status Google Drive untuk layar Beranda dan Detail Logbook.
 * Otomatis tersembunyi bila user tidak ada atau `driveStatus === 'CONNECTED'`.
 */
export function DriveReconnectBanner({
  onReconnected,
}: DriveReconnectBannerProps) {
  const { theme } = useTheme();
  const { user, reconnectGoogleDrive } = useAuth();
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!user || !shouldShowDriveBanner(user.driveStatus)) {
    return null;
  }

  const driveInfo = getDriveStatusInfo(user.driveStatus);
  const isWarning = driveInfo.tone === 'warning';
  const ink = isWarning ? theme.colors.warningInk : theme.colors.primary;

  const handleReconnectPress = async () => {
    if (isConnecting) return;
    setErrorMessage(null);
    setIsConnecting(true);

    try {
      const outcome = await reconnectGoogleDrive();
      if (outcome === 'connected' && onReconnected) {
        onReconnected();
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal menghubungkan Google Drive. Silakan coba lagi.';
      setErrorMessage(message);
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <BentoCard
      variant={isWarning ? 'warning' : 'sky'}
      accessibilityRole="alert"
    >
      <View style={styles.titleRow}>
        <MaterialIcons
          name={isWarning ? 'warning-amber' : 'cloud-off'}
          size={18}
          color={ink}
        />
        <Text style={[theme.typography.label, { color: ink, flex: 1 }]}>
          {driveInfo.title}
        </Text>
        <DriveBadge status={user.driveStatus} />
      </View>

      <Text
        style={[theme.typography.caption, { color: ink, marginTop: 8 }]}
      >
        {driveInfo.description}
      </Text>

      {errorMessage ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.dangerInk, marginTop: 8 },
          ]}
        >
          {errorMessage}
        </Text>
      ) : null}

      <PillButton
        label={isConnecting ? 'Menghubungkan...' : driveInfo.actionLabel}
        variant="dark"
        loading={isConnecting}
        onPress={() => void handleReconnectPress()}
        accessibilityLabel={driveInfo.actionLabel}
        style={styles.action}
      />
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  action: {
    marginTop: 12,
  },
});
