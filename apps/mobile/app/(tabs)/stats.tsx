import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DOCK_SCROLL_CLEARANCE } from '@/components/navigation/floating-dock';
import { BentoCard } from '@/components/ui/bento-card';
import { PersonalHeader } from '@/components/ui/personal-header';
import { useAuth } from '@/lib/auth-store';
import { formatMonthYearIndonesian, getCurrentLocalMonthString } from '@/lib/date';
import { useTheme } from '@/lib/theme-context';

/**
 * Tab Statistik. Kerangka rute untuk Fase M2; rekap bulanan lengkap
 * (kalender heatmap + KPI) diisi di Fase M3.
 */
export default function StatsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const monthLabel = formatMonthYearIndonesian(getCurrentLocalMonthString());

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: DOCK_SCROLL_CLEARANCE },
        ]}
      >
        <PersonalHeader name={user?.name} />

        <BentoCard variant="sky" rounded="hero">
          <Text
            style={[theme.typography.title, { color: theme.colors.primary }]}
          >
            Rekap {monthLabel}
          </Text>
          <View style={styles.spacer} />
          <Text
            style={[theme.typography.body, { color: theme.colors.secondary }]}
          >
            Ringkasan bulanan sedang disiapkan. Sementara ini, jumlah logbook
            bulan ini bisa dilihat di tab Hari Ini.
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
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 16,
  },
  spacer: {
    height: 8,
  },
});
