import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { formatDateIndonesian, getTodayLocalDateString } from '@/lib/date';
import { getFirstName, getInitials } from '@/lib/initials';
import { useTheme } from '@/lib/theme-context';

export interface PersonalHeaderProps {
  name?: string | null;
  /** URL foto profil tidak dipakai di sini; avatar selalu inisial nama. */
  today?: string;
  /** Bila diisi, tombol ikon pencarian ditampilkan di kanan. */
  onPressSearch?: () => void;
  style?: ViewStyle;
}

/**
 * Header sapaan di bagian atas layar tab: avatar inisial, nama pengguna,
 * tanggal hari ini, dan tombol pencarian opsional.
 */
export function PersonalHeader({
  name,
  today = getTodayLocalDateString(),
  onPressSearch,
  style,
}: PersonalHeaderProps) {
  const { theme } = useTheme();
  const firstName = getFirstName(name);

  return (
    <View style={[styles.row, style]}>
      <View
        style={[
          styles.avatar,
          {
            backgroundColor: theme.colors.heroPeriwinkle,
            borderColor: theme.colors.bentoPeriwinkleBorder,
            borderWidth: 1,
            borderRadius: theme.radius.pill,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.label,
            {
              color: theme.colors.bentoPeriwinkleInk,
              fontFamily: theme.fontFamily.displayBold,
            },
          ]}
        >
          {getInitials(name)}
        </Text>
      </View>

      <View style={styles.texts}>
        <Text
          numberOfLines={1}
          style={[
            theme.typography.title,
            { color: theme.colors.primary, fontSize: 18 },
          ]}
        >
          Halo, {firstName}
        </Text>
        <Text
          numberOfLines={1}
          style={[theme.typography.caption, { color: theme.colors.muted }]}
        >
          {formatDateIndonesian(today)}
        </Text>
      </View>

      {onPressSearch ? (
        <Pressable
          onPress={onPressSearch}
          accessibilityRole="button"
          accessibilityLabel="Cari logbook"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: theme.colors.surfaceSubtle,
              borderRadius: theme.radius.pill,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <MaterialIcons
            name="search"
            size={20}
            color={theme.colors.secondary}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
