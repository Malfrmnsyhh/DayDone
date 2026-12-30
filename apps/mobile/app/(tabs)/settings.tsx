import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { DOCK_SCROLL_CLEARANCE } from '@/components/navigation/floating-dock';
import { BentoCard } from '@/components/ui/bento-card';
import { DriveBadge } from '@/components/ui/drive-badge';
import { PillButton } from '@/components/ui/pill-button';
import { useAuth } from '@/lib/auth-store';
import { getDriveStatusInfo } from '@/lib/drive-status';
import { useTheme } from '@/lib/theme-context';
import type { ThemeMode } from '@/constants/theme';
import {
  getDeleteAccountErrorMessage,
  getUserInitials,
  isDeleteConfirmationValid,
  useDeleteAccount,
} from '@/lib/users-api';

/** Opsi switcher tema, selaras dengan web (Terang / Gelap / Sistem). */
const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: 'Terang' },
  { mode: 'dark', label: 'Gelap' },
  { mode: 'system', label: 'Sistem' },
];

export default function SettingsScreen() {
  const { theme, mode, systemScheme, setMode } = useTheme();
  const { user, reconnectGoogleDrive, logout } = useAuth();
  const router = useRouter();
  const deleteAccount = useDeleteAccount();

  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveSuccess, setDriveSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // State Modal Danger Zone (Hapus Akun)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Reset error avatar bila URL foto profil berubah
  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.avatarUrl]);

  const driveInfo = getDriveStatusInfo(user?.driveStatus);
  const initials = getUserInitials(user?.name, user?.email);
  const canConfirmDelete =
    isDeleteConfirmationValid(confirmInput) && !deleteAccount.isPending;

  const handleReconnectDrivePress = async () => {
    if (isReconnecting) return;
    setDriveError(null);
    setDriveSuccess(null);
    setIsReconnecting(true);

    try {
      const outcome = await reconnectGoogleDrive();
      if (outcome === 'connected') {
        setDriveSuccess('Google Drive berhasil terhubung.');
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal menghubungkan Google Drive. Silakan coba lagi.';
      setDriveError(message);
    } finally {
      setIsReconnecting(false);
    }
  };

  const handleLogoutPress = () => {
    if (isLoggingOut) return;

    Alert.alert(
      'Keluar dari DayDone?',
      'Sesi di perangkat ini akan diakhiri. Data logbook dan foto kamu tetap aman tersimpan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            setIsLoggingOut(true);
            try {
              await logout();
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ],
    );
  };

  const handleOpenDeleteModal = () => {
    setConfirmInput('');
    setDeleteError(null);
    setIsDeleteModalOpen(true);
  };

  const handleCloseDeleteModal = () => {
    if (deleteAccount.isPending) return;
    setIsDeleteModalOpen(false);
    setConfirmInput('');
    setDeleteError(null);
  };

  const handleExecuteDeleteAccount = async () => {
    if (!canConfirmDelete) return;
    setDeleteError(null);

    try {
      await deleteAccount.mutateAsync(confirmInput);
      setIsDeleteModalOpen(false);
      router.replace('/(auth)/login');
    } catch (error: unknown) {
      setDeleteError(getDeleteAccountErrorMessage(error));
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: DOCK_SCROLL_CLEARANCE },
        ]}
      >
        <View>
          <Text
            style={[theme.typography.display, { color: theme.colors.primary }]}
          >
            Akun
          </Text>
          <Text
            style={[theme.typography.body, { color: theme.colors.muted }]}
          >
            Kelola profil, tampilan, koneksi Google Drive, dan akun DayDone-mu.
          </Text>
        </View>

        {/* Profil — hero */}
        <BentoCard variant="hero" rounded="hero" elevated={2}>
          <View style={styles.profileRow}>
            {user?.avatarUrl && !avatarLoadError ? (
              <Image
                source={{ uri: user.avatarUrl }}
                style={[styles.avatar, { borderRadius: theme.radius.pill }]}
                onError={() => setAvatarLoadError(true)}
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  styles.avatarFallback,
                  {
                    backgroundColor: theme.colors.card,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.title,
                    {
                      color: theme.colors.primary,
                      fontFamily: theme.fontFamily.displayBold,
                    },
                  ]}
                >
                  {initials}
                </Text>
              </View>
            )}

            <View style={styles.profileInfo}>
              <Text
                numberOfLines={1}
                style={[
                  theme.typography.title,
                  { color: theme.colors.primary },
                ]}
              >
                {user?.name || 'Mahasiswa Magang'}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  theme.typography.caption,
                  { color: theme.colors.secondary },
                ]}
              >
                {user?.email || '-'}
              </Text>
            </View>
          </View>
        </BentoCard>

        {/* Preferensi tampilan — switcher 3 mode */}
        <BentoCard variant="white">
          <Text
            style={[theme.typography.label, { color: theme.colors.primary }]}
          >
            Preferensi Tampilan
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.muted, marginTop: 4 },
            ]}
          >
            Tema OS saat ini: {systemScheme === 'dark' ? 'Gelap' : 'Terang'}.
          </Text>

          <View
            // Satu grup radio supaya screen reader membacanya sebagai pilihan.
            accessibilityRole="radiogroup"
            accessibilityLabel="Pilih tema tampilan"
            style={[
              styles.segmented,
              {
                backgroundColor: theme.colors.surfaceSubtle,
                borderRadius: theme.radius.pill,
              },
            ]}
          >
            {THEME_OPTIONS.map((option) => {
              const isActive = mode === option.mode;

              return (
                <Pressable
                  key={option.mode}
                  onPress={() => setMode(option.mode)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isActive }}
                  accessibilityLabel={`Tema ${option.label}`}
                  style={({ pressed }) => [
                    styles.segment,
                    {
                      backgroundColor: isActive
                        ? theme.colors.selectedBg
                        : 'transparent',
                      borderWidth: isActive ? 1 : 0,
                      borderColor: theme.colors.selectedBorder,
                      borderRadius: theme.radius.pill,
                      opacity: pressed && !isActive ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.label,
                      {
                        color: isActive
                          ? theme.colors.selectedInk
                          : theme.colors.muted,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </BentoCard>

        {/* Koneksi Google Drive */}
        <BentoCard variant="white">
          <View style={styles.cardHeaderRow}>
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.primary, flex: 1 },
              ]}
            >
              Koneksi Google Drive
            </Text>
            <DriveBadge status={user?.driveStatus} />
          </View>

          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.secondary, marginTop: 10 },
            ]}
          >
            {driveInfo.description}
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.muted, marginTop: 8 },
            ]}
          >
            Seluruh foto dokumentasi tersimpan privat di folder Google
            Drive/DayDone milik akunmu sendiri.
          </Text>

          {driveSuccess ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.inlineNote,
                {
                  backgroundColor: theme.colors.successBg,
                  borderRadius: theme.radius.sm,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.successInk },
                ]}
              >
                {driveSuccess}
              </Text>
            </View>
          ) : null}

          {driveError ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.inlineNote,
                {
                  backgroundColor: theme.colors.dangerBg,
                  borderRadius: theme.radius.sm,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.dangerInk },
                ]}
              >
                {driveError}
              </Text>
            </View>
          ) : null}

          <PillButton
            label={
              isReconnecting ? 'Menghubungkan...' : 'Hubungkan Ulang Drive'
            }
            variant={driveInfo.tone === 'warning' ? 'accent' : 'dark'}
            loading={isReconnecting}
            onPress={() => void handleReconnectDrivePress()}
            accessibilityLabel="Hubungkan Ulang Google Drive"
            style={styles.cardAction}
          />
        </BentoCard>

        {/* Sesi perangkat */}
        <BentoCard variant="white">
          <Text
            style={[theme.typography.label, { color: theme.colors.primary }]}
          >
            Sesi Perangkat
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.secondary, marginTop: 8 },
            ]}
          >
            Keluar akan mencabut sesi perangkat ini dan membersihkan cache lokal
            agar aman saat berganti akun.
          </Text>
          <PillButton
            label={isLoggingOut ? 'Keluar...' : 'Keluar'}
            variant="secondary"
            loading={isLoggingOut}
            onPress={handleLogoutPress}
            accessibilityLabel="Keluar dari akun"
            style={styles.cardAction}
            icon={
              <MaterialIcons
                name="logout"
                size={16}
                color={theme.colors.primary}
              />
            }
          />
        </BentoCard>

        {/* Danger Zone — Hapus Akun Permanen */}
        <BentoCard variant="danger">
          <View style={styles.cardHeaderRow}>
            <MaterialIcons
              name="dangerous"
              size={18}
              color={theme.colors.dangerInk}
            />
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.dangerInk, flex: 1 },
              ]}
            >
              Zona Berbahaya
            </Text>
          </View>

          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.dangerInk, marginTop: 10 },
            ]}
          >
            Menghapus akun akan menghapus permanen seluruh catatan logbook, data
            lampiran, dan sesi kamu di server DayDone. Tindakan ini tidak dapat
            dibatalkan.
          </Text>

          <View
            style={[
              styles.inlineNote,
              {
                backgroundColor: theme.colors.successBg,
                borderRadius: theme.radius.sm,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.successInk },
              ]}
            >
              File foto asli di folder Google Drive/DayDone tetap aman dan tidak
              ikut dihapus.
            </Text>
          </View>

          <PillButton
            label="Hapus Akun Permanen"
            variant="danger"
            onPress={handleOpenDeleteModal}
            accessibilityLabel="Hapus akun permanen"
            style={styles.cardAction}
          />
        </BentoCard>
      </ScrollView>

      {/* Modal Konfirmasi Ketat Ketik "HAPUS" */}
      <Modal
        visible={isDeleteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={handleCloseDeleteModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.card,
                borderRadius: theme.radius.hero,
              },
            ]}
          >
            <Text
              style={[theme.typography.title, { color: theme.colors.primary }]}
            >
              Konfirmasi Hapus Akun
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.secondary, marginTop: 8 },
              ]}
            >
              Seluruh data logbook dan sesi kamu di DayDone akan dihapus
              permanen. File foto di Google Drive tetap aman.
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.muted, marginTop: 12 },
              ]}
            >
              Ketik HAPUS (huruf kapital persis) untuk mengonfirmasi:
            </Text>

            <TextInput
              style={[
                styles.modalInput,
                theme.typography.body,
                {
                  color: theme.colors.primary,
                  backgroundColor: theme.colors.canvas,
                  borderRadius: theme.radius.md,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
              value={confirmInput}
              onChangeText={(text) => {
                setConfirmInput(text);
                if (deleteError) setDeleteError(null);
              }}
              placeholder="Ketik HAPUS"
              placeholderTextColor={theme.colors.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!deleteAccount.isPending}
              accessibilityLabel="Konfirmasi ketik HAPUS"
            />

            {deleteError ? (
              <Text
                accessibilityRole="alert"
                style={[
                  theme.typography.caption,
                  { color: theme.colors.dangerInk, marginTop: 8 },
                ]}
              >
                {deleteError}
              </Text>
            ) : null}

            <View style={styles.modalActionsRow}>
              <PillButton
                label="Batal"
                variant="secondary"
                disabled={deleteAccount.isPending}
                onPress={handleCloseDeleteModal}
                accessibilityLabel="Batalkan hapus akun"
              />
              <PillButton
                label={deleteAccount.isPending ? 'Menghapus...' : 'Hapus Akun'}
                variant="danger"
                loading={deleteAccount.isPending}
                disabled={!canConfirmDelete}
                onPress={() => void handleExecuteDeleteAccount()}
                accessibilityLabel="Konfirmasi hapus akun permanen"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 16,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 60,
    height: 60,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    marginTop: 14,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineNote: {
    padding: 10,
    marginTop: 12,
  },
  cardAction: {
    marginTop: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    padding: 20,
  },
  modalInput: {
    minHeight: 46,
    paddingHorizontal: 14,
    marginTop: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
});
