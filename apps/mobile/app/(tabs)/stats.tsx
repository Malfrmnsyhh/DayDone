import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { MonthlyExportCard } from '@/components/monthly-export-card';
import { DOCK_SCROLL_CLEARANCE } from '@/components/navigation/floating-dock';
import { BentoCard } from '@/components/ui/bento-card';
import { PersonalHeader } from '@/components/ui/personal-header';
import { useAuth } from '@/lib/auth-store';
import {
  calculateLogStreak,
  formatMonthYearIndonesian,
  getCurrentLocalMonthString,
  getMissingWeekdays,
  getTodayLocalDateString,
  parseLocalDate,
  WEEKDAY_SHORT_LABELS,
} from '@/lib/date';
import { shiftLocalMonthString } from '@/lib/month';
import { useLogStats } from '@/lib/logs-api';
import { useTheme } from '@/lib/theme-context';

/**
 * Tab Statistik: rekap bulanan dengan grid kalender, KPI, dan navigasi bulan.
 * Semua angka berasal dari GET /logs/stats; tidak ada perhitungan server baru.
 */
export default function StatsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const today = getTodayLocalDateString();
  const currentMonth = getCurrentLocalMonthString();
  const [month, setMonth] = useState(currentMonth);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: stats, isLoading, isError, refetch } = useLogStats(month);

  const loggedDates = stats?.loggedDates ?? [];
  const isCurrentMonth = month === currentMonth;

  const missingWeekdays = useMemo(
    () => (isCurrentMonth ? getMissingWeekdays(month, loggedDates, today) : []),
    [isCurrentMonth, month, loggedDates, today],
  );

  const streak = useMemo(
    () => calculateLogStreak(loggedDates, today),
    [loggedDates, today],
  );

  // Grid kalender: sel kosong di depan agar tanggal 1 jatuh di kolom harinya.
  const calendarCells = useMemo(() => {
    const [year, monthNumber] = month.split('-').map(Number);
    const daysInMonth = new Date(year, monthNumber, 0).getDate();
    const firstWeekday = (parseLocalDate(`${month}-01`).getDay() + 6) % 7;

    const leading: (string | null)[] = Array.from(
      { length: firstWeekday },
      () => null,
    );
    const days = Array.from(
      { length: daysInMonth },
      (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
    );

    return [...leading, ...days];
  }, [month]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const loggedSet = new Set(loggedDates);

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
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.accent]}
            tintColor={theme.colors.accent}
          />
        }
      >
        <PersonalHeader name={user?.name} today={today} />

        {/* Navigasi bulan; bulan mendatang tidak bisa dibuka */}
        <View style={styles.monthNav}>
          <Pressable
            onPress={() => setMonth(shiftLocalMonthString(month, -1))}
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            style={({ pressed }) => [
              styles.navButton,
              {
                backgroundColor: theme.colors.surfaceSubtle,
                borderRadius: theme.radius.pill,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <MaterialIcons
              name="chevron-left"
              size={22}
              color={theme.colors.primary}
            />
          </Pressable>

          <Text
            style={[theme.typography.title, { color: theme.colors.primary }]}
          >
            {formatMonthYearIndonesian(month)}
          </Text>

          <Pressable
            disabled={isCurrentMonth}
            onPress={() => setMonth(shiftLocalMonthString(month, 1))}
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            accessibilityState={{ disabled: isCurrentMonth }}
            style={({ pressed }) => [
              styles.navButton,
              {
                backgroundColor: theme.colors.surfaceSubtle,
                borderRadius: theme.radius.pill,
                opacity: isCurrentMonth ? 0.4 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={theme.colors.primary}
            />
          </Pressable>
        </View>

        {isError ? (
          <BentoCard variant="danger" elevated={0}>
            <Text
              style={[theme.typography.body, { color: theme.colors.dangerInk }]}
            >
              Gagal memuat statistik bulan ini. Periksa koneksi lalu tarik ke
              bawah untuk memuat ulang.
            </Text>
          </BentoCard>
        ) : null}

        {/* KPI utama */}
        <View style={styles.kpiRow}>
          <BentoCard variant="amber" style={styles.kpiCard}>
            <Text
              style={[
                theme.typography.display,
                { color: theme.colors.bentoAmberInk },
              ]}
            >
              {isLoading ? '–' : (stats?.totalThisMonth ?? 0)}
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.bentoAmberInk, opacity: 0.85 },
              ]}
            >
              Logbook bulan ini
            </Text>
          </BentoCard>

          <BentoCard variant="sky" style={styles.kpiCard}>
            <Text
              style={[
                theme.typography.display,
                { color: theme.colors.bentoSkyInk },
              ]}
            >
              {isLoading ? '–' : (stats?.totalAllTime ?? 0)}
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.bentoSkyInk, opacity: 0.85 },
              ]}
            >
              Total sepanjang magang
            </Text>
          </BentoCard>
        </View>

        {isCurrentMonth ? (
          <View style={styles.kpiRow}>
            <BentoCard variant="lilac" style={styles.kpiCard}>
              <Text
                style={[
                  theme.typography.display,
                  { color: theme.colors.bentoLilacInk },
                ]}
              >
                {isLoading ? '–' : streak}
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

            <BentoCard
              variant={missingWeekdays.length > 0 ? 'warning' : 'emerald'}
              style={styles.kpiCard}
            >
              <Text
                style={[
                  theme.typography.display,
                  {
                    color:
                      missingWeekdays.length > 0
                        ? theme.colors.warningInk
                        : theme.colors.successInk,
                  },
                ]}
              >
                {isLoading ? '–' : missingWeekdays.length}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color:
                      missingWeekdays.length > 0
                        ? theme.colors.warningInk
                        : theme.colors.successInk,
                  },
                ]}
              >
                Hari kerja belum diisi
              </Text>
            </BentoCard>
          </View>
        ) : null}

        {/* Grid kalender bulan */}
        <BentoCard variant="white" rounded="hero">
          <Text
            style={[theme.typography.label, { color: theme.colors.primary }]}
          >
            Kalender {formatMonthYearIndonesian(month)}
          </Text>

          <View style={styles.weekdayRow}>
            {WEEKDAY_SHORT_LABELS.map((label) => (
              <Text
                key={label}
                numberOfLines={1}
                style={[
                  theme.typography.caption,
                  { color: theme.colors.muted, width: `${100 / 7}%` },
                  styles.weekdayLabel,
                ]}
              >
                {label}
              </Text>
            ))}
          </View>

          {isLoading ? (
            <View style={styles.calendarLoading}>
              <ActivityIndicator size="small" color={theme.colors.accent} />
            </View>
          ) : (
            <View style={styles.calendarGrid}>
              {calendarCells.map((date, index) => {
                if (!date) {
                  return (
                    <View key={`empty-${index}`} style={styles.calendarCell} />
                  );
                }

                const hasLog = loggedSet.has(date);
                const isToday = date === today;
                const isFuture = date > today;
                const weekdayIndex = (parseLocalDate(date).getDay() + 6) % 7;
                const isWeekend = weekdayIndex >= 5;
                const isMissed = !hasLog && !isFuture && !isWeekend;

                let background = 'transparent';
                let ink = theme.colors.secondary;
                let borderColor = 'transparent';
                let borderWidth = 0;
                let borderStyle: 'solid' | 'dashed' = 'solid';

                if (hasLog) {
                  background = theme.colors.successBg;
                  ink = theme.colors.successInk;
                  borderColor = theme.colors.successBorder;
                  borderWidth = 1;
                } else if (isMissed) {
                  background = theme.colors.warningBg;
                  ink = theme.colors.warningInk;
                  borderColor = theme.colors.warningBorder;
                  borderWidth = 1;
                  borderStyle = 'dashed';
                } else if (isFuture) {
                  ink = theme.colors.disabledInk;
                }

                if (isToday) {
                  if (!hasLog && !isMissed) {
                    background = theme.colors.calendarTodayBg;
                    ink = theme.colors.calendarTodayInk;
                  }
                  borderColor = theme.colors.calendarTodayBorder;
                  borderWidth = 2;
                  borderStyle = 'solid';
                }

                return (
                  <View key={date} style={styles.calendarCell}>
                    <View
                      accessible
                      accessibilityLabel={`${date}: ${
                        hasLog
                          ? 'ada logbook'
                          : isFuture
                            ? 'belum waktunya'
                            : isWeekend
                              ? 'akhir pekan'
                              : 'belum diisi'
                      }`}
                      style={[
                        styles.calendarDay,
                        {
                          backgroundColor: background,
                          borderRadius: theme.radius.sm,
                          borderWidth,
                          borderColor,
                          borderStyle,
                        },
                      ]}
                    >
                      <Text style={[theme.typography.caption, { color: ink }]}>
                        {Number(date.slice(8, 10))}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.legendRow}>
            <LegendDot
              color={theme.colors.successBg}
              label="Ada logbook"
              textColor={theme.colors.muted}
            />
            <LegendDot
              color={theme.colors.warningBg}
              label="Belum diisi"
              textColor={theme.colors.muted}
            />
          </View>
        </BentoCard>

        {/* Ekspor rekap bulan aktif (PDF/DOCX), sinkron dengan `month` di atas */}
        <MonthlyExportCard month={month} />

        {/* Daftar hari kerja kosong, langsung bisa diisi */}
        {missingWeekdays.length > 0 ? (
          <BentoCard variant="white">
            <Text
              style={[theme.typography.label, { color: theme.colors.primary }]}
            >
              Lengkapi yang terlewat
            </Text>
            <View style={styles.chipsRow}>
              {missingWeekdays.map((missingDate) => (
                <Pressable
                  key={missingDate}
                  onPress={() =>
                    router.push({
                      pathname: '/logs/new',
                      params: { date: missingDate },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Tulis logbook tanggal ${missingDate}`}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: theme.colors.warningBg,
                      borderColor: theme.colors.warningBorder,
                      borderWidth: 1,
                      borderStyle: 'dashed',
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
                    + {Number(missingDate.slice(8, 10))}
                  </Text>
                </Pressable>
              ))}
            </View>
          </BentoCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function LegendDot({
  color,
  label,
  textColor,
}: {
  color: string;
  label: string;
  textColor: string;
}) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, { backgroundColor: color }]} />
      <Text style={{ color: textColor, fontSize: 12 }}>{label}</Text>
    </View>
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
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  weekdayLabel: {
    textAlign: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  calendarCell: {
    width: `${100 / 7}%`,
    padding: 2,
  },
  calendarDay: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarLoading: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    minWidth: 44,
    minHeight: 36,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
