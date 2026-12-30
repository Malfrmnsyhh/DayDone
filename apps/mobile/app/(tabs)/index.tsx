import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";

import { DriveReconnectBanner } from "@/components/drive-banner";
import { DOCK_SCROLL_CLEARANCE } from "@/components/navigation/floating-dock";
import { BentoCard } from "@/components/ui/bento-card";
import { DriveBadge } from "@/components/ui/drive-badge";
import { PersonalHeader } from "@/components/ui/personal-header";
import { PillButton } from "@/components/ui/pill-button";
import { WeeklyDateStrip } from "@/components/ui/weekly-date-strip";
import { useAuth } from "@/lib/auth-store";
import {
  calculateLogStreak,
  formatMonthYearIndonesian,
  formatShortDateIndonesian,
  getCurrentLocalMonthString,
  getMissingWeekdays,
  getTodayLocalDateString,
} from "@/lib/date";
import { shouldShowDriveBanner } from "@/lib/drive-status";
import { useLogByDate, useLogStats } from "@/lib/logs-api";
import { useTheme } from "@/lib/theme-context";

export default function HomeScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const today = getTodayLocalDateString();
  const currentMonth = getCurrentLocalMonthString();

  const monthLabel = formatMonthYearIndonesian(currentMonth);
  const showReconnectBanner = shouldShowDriveBanner(user?.driveStatus);

  const {
    data: todayLog,
    isLoading: isTodayLoading,
    isError: isTodayError,
    refetch: refetchToday,
  } = useLogByDate(today);

  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
  } = useLogStats(currentMonth);

  const missingWeekdays = useMemo(
    () => getMissingWeekdays(currentMonth, stats?.loggedDates ?? [], today),
    [currentMonth, stats?.loggedDates, today],
  );

  const streak = useMemo(
    () => calculateLogStreak(stats?.loggedDates ?? [], today),
    [stats?.loggedDates, today],
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchToday(), refetchStats()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleQuickWritePress = () => {
    router.push({ pathname: "/logs/new", params: { date: today } });
  };

  const openLogByDate = (date: string) => {
    router.push({ pathname: "/(tabs)/logs", params: { from: date, to: date } });
  };

  const openNewLogForDate = (date: string) => {
    router.push({ pathname: "/logs/new", params: { date } });
  };

  // Hero hijau saat hari ini sudah terisi, hero deep indigo/periwinkle saat masih kosong.
  const heroVariant = todayLog ? "emerald" : "hero";
  const heroInk = todayLog ? theme.colors.successInk : theme.colors.primary;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: DOCK_SCROLL_CLEARANCE },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.accent]}
            tintColor={theme.colors.accent}
          />
        }
      >
        <PersonalHeader
          name={user?.name}
          today={today}
          onPressSearch={() => router.push("/(tabs)/logs")}
        />

        <DriveReconnectBanner />

        {/* Strip 7 hari: lompat ke logbook yang ada, atau isi hari kosong */}
        <WeeklyDateStrip
          loggedDates={stats?.loggedDates ?? []}
          today={today}
          onSelectLoggedDate={openLogByDate}
          onSelectEmptyDate={openNewLogForDate}
        />

        {/* Row 1 — Hero status hari ini */}
        <BentoCard variant={heroVariant} rounded="hero" elevated={2}>
          <View style={styles.heroTop}>
            <Text style={[theme.typography.label, { color: heroInk }]}>
              Status Hari Ini
            </Text>
            {!isTodayLoading && !isTodayError ? (
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: todayLog
                      ? theme.colors.successSolid
                      : theme.colors.selectedBg,
                    borderWidth: todayLog ? 0 : 1,
                    borderColor: theme.colors.selectedBorder,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color: todayLog
                        ? theme.colors.successSolidInk
                        : theme.colors.selectedInk,
                    },
                  ]}
                >
                  {todayLog ? "Sudah Diisi" : "Belum Diisi"}
                </Text>
              </View>
            ) : null}
          </View>

          {isTodayLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={heroInk} />
              <Text style={[theme.typography.body, { color: heroInk }]}>
                Memuat status hari ini...
              </Text>
            </View>
          ) : isTodayError ? (
            <View style={styles.block}>
              <Text style={[theme.typography.body, { color: heroInk }]}>
                Gagal memuat status logbook hari ini. Pastikan koneksi ke server
                aktif.
              </Text>
              <PillButton
                label="Coba Lagi"
                variant="secondary"
                onPress={() => refetchToday()}
                accessibilityLabel="Coba lagi muat status hari ini"
                style={styles.heroButton}
              />
            </View>
          ) : todayLog ? (
            <View style={styles.block}>
              <Text
                numberOfLines={3}
                style={[theme.typography.body, { color: heroInk }]}
              >
                {todayLog.description}
              </Text>
              <Text style={[theme.typography.caption, { color: heroInk }]}>
                {todayLog.attachmentCount > 0
                  ? `${todayLog.attachmentCount} foto dokumentasi terlampir`
                  : "Belum ada foto dokumentasi"}
              </Text>
              <PillButton
                label="Lihat Detail Hari Ini"
                variant="dark"
                accessibilityLabel="Lihat detail logbook hari ini"
                onPress={() =>
                  router.push({
                    pathname: "/logs/[id]",
                    params: { id: todayLog.id },
                  })
                }
                style={styles.heroButton}
              />
            </View>
          ) : (
            <View style={styles.block}>
              <Text
                style={[
                  theme.typography.display,
                  { color: heroInk, fontSize: 24, lineHeight: 32 },
                ]}
              >
                Belum ada catatan hari ini
              </Text>
              <Text style={[theme.typography.body, { color: heroInk }]}>
                Catat kegiatan magangmu sebelum pulang agar tidak terlupa.
              </Text>
              <PillButton
                label="Tulis Logbook Cepat"
                variant="dark"
                accessibilityLabel="Tulis logbook cepat"
                onPress={handleQuickWritePress}
                icon={
                  <MaterialIcons
                    name="edit"
                    size={16}
                    color={theme.colors.actionPrimaryInk}
                  />
                }
                style={styles.heroButton}
              />
            </View>
          )}
        </BentoCard>

        {/* Row 2 — 3 KPI pastel/tinted asimetris */}
        <View style={styles.kpiRow}>
          <BentoCard variant="amber" style={styles.kpiWide}>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.bentoAmberInk, opacity: 0.85 },
              ]}
            >
              {monthLabel}
            </Text>
            <Text
              style={[
                theme.typography.display,
                { color: theme.colors.bentoAmberInk },
              ]}
            >
              {isStatsLoading ? "–" : (stats?.totalThisMonth ?? 0)}
            </Text>
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.bentoAmberInk },
              ]}
            >
              Logbook bulan ini
            </Text>
          </BentoCard>

          <View style={styles.kpiColumn}>
            <BentoCard variant="sky" style={styles.kpiSmall}>
              <Text
                style={[
                  theme.typography.title,
                  { color: theme.colors.bentoSkyInk },
                ]}
              >
                {isStatsLoading ? "–" : (stats?.totalAllTime ?? 0)}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.bentoSkyInk, opacity: 0.85 },
                ]}
              >
                Total logbook
              </Text>
            </BentoCard>

            <BentoCard variant="lilac" style={styles.kpiSmall}>
              <Text
                style={[
                  theme.typography.title,
                  { color: theme.colors.bentoLilacInk },
                ]}
              >
                {isStatsLoading ? "–" : streak}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.bentoLilacInk, opacity: 0.85 },
                ]}
              >
                Hari berturut
              </Text>
            </BentoCard>
          </View>
        </View>

        {/* Row 3 — Hari kerja yang masih kosong */}
        {!isStatsLoading && missingWeekdays.length > 0 ? (
          <BentoCard variant="white">
            <Text
              style={[theme.typography.label, { color: theme.colors.primary }]}
            >
              Hari kerja belum diisi ({missingWeekdays.length})
            </Text>
            <View style={styles.chipsRow}>
              {missingWeekdays.map((missingDate) => (
                <Pressable
                  key={missingDate}
                  onPress={() => openNewLogForDate(missingDate)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tulis logbook tanggal ${formatShortDateIndonesian(missingDate)}`}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: theme.colors.warningBg,
                      borderColor: theme.colors.warningBorder,
                      borderWidth: 1,
                      borderStyle: "dashed",
                      borderRadius: theme.radius.pill,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.warningInk },
                    ]}
                  >
                    + {formatShortDateIndonesian(missingDate)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </BentoCard>
        ) : null}

        {/* Status Drive hanya saat terhubung; kondisi lain ditangani banner */}
        {!showReconnectBanner ? (
          <BentoCard variant="white" elevated={0}>
            <View style={styles.driveRow}>
              <DriveBadge status={user?.driveStatus} />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.muted, flex: 1 },
                ]}
              >
                Foto dokumentasi tersimpan di folder DayDone pada Drive-mu.
              </Text>
            </View>
          </BentoCard>
        ) : null}
      </ScrollView>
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
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  block: {
    marginTop: 12,
    gap: 8,
  },
  heroButton: {
    marginTop: 8,
  },
  loadingRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 12,
  },
  kpiWide: {
    flex: 1.15,
    justifyContent: "center",
    gap: 2,
  },
  kpiColumn: {
    flex: 1,
    gap: 12,
  },
  kpiSmall: {
    flex: 1,
    justifyContent: "center",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  chip: {
    paddingHorizontal: 12,
    // Tinggi chip dijaga agar target sentuh tetap nyaman.
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  driveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
