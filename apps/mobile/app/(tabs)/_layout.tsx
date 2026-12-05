import React from 'react';
import { Tabs } from 'expo-router';

import { FloatingDock } from '@/components/navigation/floating-dock';

/**
 * Tab bar bawaan diganti Floating Dark Pill Dock lewat prop `tabBar`.
 * Ikon dan warna diatur di dalam komponen dock, sehingga di sini cukup
 * mendaftarkan rute dan judulnya.
 */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingDock {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Hari Ini' }} />
      <Tabs.Screen name="logs" options={{ title: 'Logbook' }} />
      <Tabs.Screen name="stats" options={{ title: 'Statistik' }} />
      <Tabs.Screen name="settings" options={{ title: 'Akun' }} />
    </Tabs>
  );
}
