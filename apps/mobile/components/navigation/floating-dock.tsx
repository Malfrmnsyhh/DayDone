import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { MaterialIcons } from '@expo/vector-icons';

import { useTheme } from '@/lib/theme-context';

type MaterialIconName = keyof typeof MaterialIcons.glyphMap;

/** Ikon per rute tab. Rute yang tidak terdaftar memakai ikon netral. */
const ICON_BY_ROUTE: Record<string, MaterialIconName> = {
  index: 'today',
  logs: 'article',
  stats: 'insights',
  settings: 'person',
};

/** Tinggi dock + jarak aman; dipakai layar untuk menyisakan ruang scroll. */
export const DOCK_HEIGHT = 72;
export const DOCK_SCROLL_CLEARANCE = 104;

/**
 * Tab bar kustom berbentuk pill gelap yang melayang di atas konten.
 *
 * Dipasang lewat prop `tabBar` pada `<Tabs>` supaya tetap memakai state
 * navigasi expo-router (tidak ada logika rute yang digandakan di sini).
 */
export function FloatingDock({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { theme } = useTheme();
  const isDark = theme.scheme === 'dark';

  return (
    <View
      style={[
        styles.wrapper,
        {
          // Jaga jarak dari gesture bar / tombol navigasi Android.
          bottom: Math.max(insets.bottom, 12),
          backgroundColor: theme.colors.dock,
          borderRadius: theme.radius.pill,
          borderWidth: isDark ? 1 : 0,
          borderColor: theme.colors.borderSubtle,
          ...theme.elevation[3],
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.title === 'string' ? options.title : route.name;
        const isFocused = state.index === index;
        const iconName = ICON_BY_ROUTE[route.name] ?? 'circle';

        // Light: dock gelap dengan kapsul aktif putih; Dark: dock gelap bertingkat
        // dengan kapsul aktif ungu bertinta & border aksen agar tidak menyilaukan.
        const ink = isDark
          ? isFocused
            ? theme.colors.selectedInk
            : theme.colors.muted
          : isFocused
            ? theme.colors.dock
            : theme.colors.dockActive;

        // Mengikuti perilaku BottomTabBar bawaan expo-router: emit tabPress
        // dulu supaya layar bisa membatalkannya, baru pindah tab.
        const handlePress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={handlePress}
            onLongPress={() => {
              emitter.emit({ type: 'tabLongPress', target: route.key });
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            style={({ pressed }) => [
              styles.tab,
              {
                borderRadius: theme.radius.pill,
                backgroundColor: isFocused
                  ? theme.colors.dockActive
                  : 'transparent',
                borderWidth: isFocused && isDark ? 1 : 0,
                borderColor: theme.colors.selectedBorder,
                opacity: pressed && !isFocused ? 0.7 : 1,
              },
            ]}
          >
            <MaterialIcons name={iconName} size={20} color={ink} />
            <Text
              numberOfLines={1}
              style={[
                theme.typography.caption,
                {
                  color: ink,
                  fontFamily: isFocused
                    ? theme.fontFamily.bodySemiBold
                    : theme.fontFamily.body,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: DOCK_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    // Target sentuh minimum 48x52 sesuai rencana integrasi.
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
});
