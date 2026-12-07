import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";

import { AuthProvider, useAuth } from "@/lib/auth-store";
import { ThemeProvider, useTheme } from "@/lib/theme-context";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  anchor: "(tabs)",
};

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
    },
  },
});

function RootLayoutNavigation() {
  const { theme, scheme } = useTheme();
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!isAuthenticated && !inAuthGroup) {
      // Belum login -> arahkan ke layar login
      router.replace("/(auth)/login");
    } else if (isAuthenticated && inAuthGroup) {
      // Sudah login -> arahkan ke tab beranda
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.colors.canvas },
        ]}
      >
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  // Header bawaan Stack ikut token tema supaya tidak ada warna hardcoded.
  const headerOptions = {
    headerShown: true,
    headerBackTitle: "Kembali",
    headerStyle: { backgroundColor: theme.colors.canvas },
    headerTintColor: theme.colors.primary,
    headerTitleStyle: {
      color: theme.colors.primary,
      fontFamily: theme.fontFamily.displaySemiBold,
    },
  } as const;

  // Ikon status bar Android (jam/baterai) mengikuti tema aktif: gelap di atas
  // kanvas terang, terang di atas kanvas gelap. Android edge-to-edge
  // mengabaikan backgroundColor, jadi latarnya tetap `canvas` dari layar.
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="logs/new"
          options={{ ...headerOptions, title: 'Tulis Logbook' }}
        />
        <Stack.Screen
          name="logs/[id]/index"
          options={{ ...headerOptions, title: 'Detail Logbook' }}
        />
        <Stack.Screen
          name="logs/[id]/edit"
          options={{ ...headerOptions, title: 'Ubah Logbook' }}
        />
        <Stack.Screen
          name="tags/index"
          options={{ ...headerOptions, title: 'Tag & Kategori' }}
        />
        <Stack.Screen
          name="tags/[id]"
          options={{ ...headerOptions, title: 'Koleksi Tag' }}
        />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  // Poppins untuk heading/display, Inter untuk body (FigCraft v2.0).
  // Paket @expo-google-fonts murni JS, jadi tidak perlu rebuild APK.
  const [loaded, error] = useFonts({
    Poppins_600SemiBold,
    Poppins_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    // Masih dipakai layar sisa template Expo (app/modal.tsx -> MonoText).
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RootLayoutNavigation />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
