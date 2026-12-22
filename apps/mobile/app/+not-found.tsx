import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';

import { ScreenState } from '@/components/ui/screen-state';
import { useTheme } from '@/lib/theme-context';

export default function NotFoundScreen() {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Halaman Tidak Ditemukan',
          headerStyle: { backgroundColor: theme.colors.canvas },
          headerTintColor: theme.colors.primary,
          headerTitleStyle: {
            color: theme.colors.primary,
            fontFamily: theme.fontFamily.displaySemiBold,
          },
        }}
      />
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState
          variant="notFound"
          title="Halaman Tidak Ditemukan"
          message="Halaman yang Anda buka tidak tersedia atau tautannya sudah berubah."
          actionLabel="Kembali ke Beranda"
          onAction={() => router.replace('/(tabs)')}
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
});
