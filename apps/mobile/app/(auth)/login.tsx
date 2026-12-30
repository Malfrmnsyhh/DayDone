import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { useAuth } from '@/lib/auth-store';
import { requestGoogleServerAuthCode } from '@/lib/google-signin';
import { useTheme } from '@/lib/theme-context';

export default function LoginScreen() {
  const { theme } = useTheme();
  const { loginWithGoogle } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGoogleLoginPress = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const serverAuthCode = await requestGoogleServerAuthCode();
      if (!serverAuthCode) {
        // Pengguna membatalkan dialog Google sendiri
        return;
      }

      await loginWithGoogle(serverAuthCode);
      // Jika sukses, RootLayoutNavigation di app/_layout.tsx
      // otomatis mengarahkan user ke /(tabs)
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal masuk dengan Google. Silakan coba lagi.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero: brand + janji produk */}
        <BentoCard variant="hero" rounded="hero" elevated={2}>
          <View style={styles.brandRow}>
            <View
              style={[
                styles.brandMark,
                {
                  backgroundColor: theme.colors.logoBg,
                  borderColor: theme.colors.logoBorder,
                  borderWidth: 1,
                  borderRadius: theme.radius.sm,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.label,
                  {
                    color: theme.colors.logoInk,
                    fontFamily: theme.fontFamily.displayBold,
                  },
                ]}
              >
                DD
              </Text>
            </View>
            <Text
              style={[
                theme.typography.label,
                {
                  color: theme.colors.primary,
                  fontFamily: theme.fontFamily.displaySemiBold,
                },
              ]}
            >
              DayDone
            </Text>
          </View>

          <Text
            style={[
              theme.typography.display,
              { color: theme.colors.primary, marginTop: 20 },
            ]}
          >
            Logbook magang, selesai dalam 30 detik.
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.secondary, marginTop: 8 },
            ]}
          >
            Catat kegiatan harian dan simpan foto dokumentasi langsung di Google
            Drive pribadimu.
          </Text>
        </BentoCard>

        {/* Dua mini bento sebagai ringkasan aturan utama produk */}
        <View style={styles.miniRow}>
          <BentoCard variant="amber" style={styles.miniCard}>
            <MaterialIcons
              name="event-available"
              size={20}
              color={theme.colors.bentoAmberInk}
            />
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.bentoAmberInk, marginTop: 8 },
              ]}
            >
              1 Hari 1 Log
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.bentoAmberInk, opacity: 0.85 },
              ]}
            >
              Tanggal tidak bisa ganda
            </Text>
          </BentoCard>

          <BentoCard variant="sky" style={styles.miniCard}>
            <MaterialIcons
              name="photo-library"
              size={20}
              color={theme.colors.bentoSkyInk}
            />
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.bentoSkyInk, marginTop: 8 },
              ]}
            >
              Maks. 5 Foto
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.bentoSkyInk, opacity: 0.85 },
              ]}
            >
              Per logbook harian
            </Text>
          </BentoCard>
        </View>

        {errorMessage ? (
          <BentoCard variant="danger" elevated={0}>
            <Text
              accessibilityRole="alert"
              style={[
                theme.typography.body,
                { color: theme.colors.dangerInk },
              ]}
            >
              {errorMessage}
            </Text>
          </BentoCard>
        ) : null}

        <PillButton
          label={isSubmitting ? 'Memproses...' : 'Masuk dengan Google'}
          variant="dark"
          fullWidth
          loading={isSubmitting}
          onPress={handleGoogleLoginPress}
          accessibilityLabel="Masuk dengan Google"
          style={styles.loginButton}
          icon={
            <MaterialIcons
              name="login"
              size={18}
              color={theme.colors.actionPrimaryInk}
            />
          }
        />

        {/* Transparansi izin: scope yang diminta disebut eksplisit */}
        <BentoCard variant="emerald" elevated={0}>
          <View style={styles.privacyRow}>
            <MaterialIcons
              name="lock"
              size={18}
              color={theme.colors.successInk}
            />
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.successInk },
              ]}
            >
              Privasi Penyimpanan
            </Text>
          </View>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.successInk, marginTop: 6 },
            ]}
          >
            DayDone hanya meminta izin drive.file, yaitu membuat dan mengelola
            foto di folder DayDone pada Google Drive pribadimu. File lain di
            Drive tidak bisa dibaca aplikasi ini.
          </Text>
        </BentoCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniRow: {
    flexDirection: 'row',
    gap: 12,
  },
  miniCard: {
    flex: 1,
  },
  loginButton: {
    minHeight: 48,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
