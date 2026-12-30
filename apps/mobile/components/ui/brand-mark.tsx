import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/lib/theme-context';

const BRAND_GLYPH_SOURCE = require('@/assets/images/brand-mark-glyph.png');

export interface BrandMarkProps {
  /** Ukuran sisi tile logo dalam dp. Default: 36. */
  size?: number;
  /**
   * True bila logo berdampingan dengan teks "DayDone" agar screen reader tidak
   * membacanya berulang. Set false bila logo berdiri sendiri.
   */
  decorative?: boolean;
  /** Label aksesibilitas saat `decorative={false}`. Default: "Logo DayDone". */
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Komponen logo resmi DayDone (tile monogram DD) untuk antarmuka mobile.
 * Merender glyph vektor turunan master `assets/brand/daydone-logo-master.svg`
 * yang beradaptasi otomatis dengan token warna Light/Dark (`logoBg`, `logoBorder`, `logoInk`).
 */
export function BrandMark({
  size = 36,
  decorative = true,
  label = 'Logo DayDone',
  style,
}: BrandMarkProps) {
  const { theme } = useTheme();
  const borderRadius = size >= 44 ? theme.radius.md : theme.radius.sm;

  return (
    <View
      accessible={!decorative}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : label}
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: theme.colors.logoBg,
          borderColor: theme.colors.logoBorder,
        },
        style,
      ]}
    >
      <Image
        source={BRAND_GLYPH_SOURCE}
        resizeMode="contain"
        accessible={false}
        style={{
          width: size,
          height: size,
          tintColor: theme.colors.logoInk,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
