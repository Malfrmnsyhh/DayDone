import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import {
  getCurrentWeekDates,
  getTodayLocalDateString,
  parseLocalDate,
  WEEKDAY_SHORT_LABELS,
} from '@/lib/date';
import { useTheme } from '@/lib/theme-context';

const WEEKDAY_NAMES = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export interface WeeklyDateStripProps {
  /** Tanggal YYYY-MM-DD yang sudah punya logbook. */
  loggedDates?: readonly string[];
  today?: string;
  /** Dipanggil saat kapsul tanggal yang sudah terisi ditekan. */
  onSelectLoggedDate?: (date: string) => void;
  /** Dipanggil saat kapsul hari kerja yang masih kosong ditekan. */
  onSelectEmptyDate?: (date: string) => void;
  style?: ViewStyle;
}

/**
 * Strip 7 kapsul hari Senin–Minggu untuk layar Beranda.
 *
 * Aturan tampilan:
 * - Hari ini memakai kapsul gelap berkontras tinggi.
 * - Tanggal yang sudah ada logbooknya memakai kapsul pastel sky.
 * - Hari kerja yang masih kosong memakai kapsul amber sebagai ajakan mengisi.
 * - Tanggal yang belum terjadi dinonaktifkan.
 */
export function WeeklyDateStrip({
  loggedDates = [],
  today = getTodayLocalDateString(),
  onSelectLoggedDate,
  onSelectEmptyDate,
  style,
}: WeeklyDateStripProps) {
  const { theme } = useTheme();
  const week = getCurrentWeekDates(today);
  const logged = new Set(loggedDates);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, { gap: theme.spacing[2] }, style]}
    >
      {week.map((date, index) => {
        const isToday = date === today;
        const isFuture = date > today;
        const hasLog = logged.has(date);
        const weekdayIndex = (parseLocalDate(date).getDay() + 6) % 7; // 0 = Senin
        const isWeekend = weekdayIndex >= 5;
        const isEmptyWorkday = !hasLog && !isFuture && !isWeekend;

        let background = theme.colors.surfaceSubtle;
        let borderColor = theme.colors.borderSubtle;
        let borderWidth = 1;
        let borderStyle: 'solid' | 'dashed' = 'solid';
        let ink = theme.colors.secondary;

        if (isToday) {
          background = theme.colors.calendarTodayBg;
          borderColor = theme.colors.calendarTodayBorder;
          borderWidth = 2;
          ink = theme.colors.calendarTodayInk;
        } else if (hasLog) {
          background = theme.colors.card;
          borderColor = theme.colors.borderDefault;
          ink = theme.colors.primary;
        } else if (isEmptyWorkday) {
          background = theme.colors.warningBg;
          borderColor = theme.colors.warningBorder;
          borderStyle = 'dashed';
          ink = theme.colors.warningInk;
        } else if (isFuture) {
          background = theme.colors.surfaceSubtle;
          borderColor = theme.colors.borderSubtle;
          ink = theme.colors.disabledInk;
        }

        const isPressable =
          !isFuture && (hasLog ? Boolean(onSelectLoggedDate) : isEmptyWorkday);

        const statusText = hasLog
          ? 'sudah ada logbook'
          : isFuture
            ? 'belum waktunya'
            : 'belum ada logbook';

        return (
          <Pressable
            key={date}
            disabled={!isPressable}
            accessibilityRole="button"
            accessibilityLabel={`${WEEKDAY_NAMES[index]} ${date}, ${statusText}`}
            accessibilityState={{ selected: isToday, disabled: !isPressable }}
            onPress={() => {
              if (hasLog) {
                onSelectLoggedDate?.(date);
              } else if (isEmptyWorkday) {
                onSelectEmptyDate?.(date);
              }
            }}
            style={({ pressed }) => [
              styles.capsule,
              {
                backgroundColor: background,
                borderColor,
                borderWidth,
                borderStyle,
                borderRadius: theme.radius.pill,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: ink }]}>
              {WEEKDAY_SHORT_LABELS[index]}
            </Text>
            <Text
              style={[
                theme.typography.label,
                { color: ink, fontFamily: theme.fontFamily.displaySemiBold },
              ]}
            >
              {Number(date.slice(8, 10))}
            </Text>
            <View
              style={[
                styles.marker,
                hasLog
                  ? { backgroundColor: theme.colors.successSolid }
                  : isToday
                    ? {
                        backgroundColor: 'transparent',
                        borderWidth: 1.5,
                        borderColor: theme.colors.calendarTodayBorder,
                      }
                    : isEmptyWorkday
                      ? {
                          backgroundColor: 'transparent',
                          borderWidth: 1.5,
                          borderColor: theme.colors.warningSolid,
                        }
                      : { backgroundColor: 'transparent' },
              ]}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  capsule: {
    // Target sentuh minimum 44x44 sesuai NFR-08.
    minWidth: 46,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 2,
  },
  marker: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
});
