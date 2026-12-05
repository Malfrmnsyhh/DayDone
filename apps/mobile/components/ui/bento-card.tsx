import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/lib/theme-context';

/** Varian latar kartu Bento sesuai palet Soft Pastel FigCraft. */
export type BentoVariant =
  | 'white'
  | 'periwinkle'
  | 'amber'
  | 'sky'
  | 'lilac'
  | 'emerald'
  | 'warning'
  | 'danger';

export interface BentoCardProps extends ViewProps {
  variant?: BentoVariant;
  /** `bento` = 24, `hero` = 28 (kartu utama/hero). */
  rounded?: 'bento' | 'hero';
  /** Level elevasi 0–3. Default 1. */
  elevated?: 0 | 1 | 2 | 3;
  /** Matikan padding bawaan bila kartu mengatur isinya sendiri. */
  noPadding?: boolean;
}

/**
 * Kartu dasar bergaya Soft Pastel Bento.
 *
 * Warna diambil dari tema aktif, jadi kartu otomatis ikut Light/Dark tanpa
 * perlu menulis warna di layar pemakainya.
 */
export function BentoCard({
  variant = 'white',
  rounded = 'bento',
  elevated = 1,
  noPadding = false,
  style,
  children,
  ...rest
}: BentoCardProps) {
  const { theme } = useTheme();

  const backgroundByVariant: Record<BentoVariant, string> = {
    white: theme.colors.card,
    periwinkle: theme.colors.heroPeriwinkle,
    amber: theme.colors.bentoAmber,
    sky: theme.colors.bentoSky,
    lilac: theme.colors.bentoLilac,
    emerald: theme.colors.successBg,
    warning: theme.colors.warningBg,
    danger: theme.colors.dangerBg,
  };

  const cardStyle: ViewStyle = {
    backgroundColor: backgroundByVariant[variant],
    borderRadius: theme.radius[rounded],
    padding: noPadding ? 0 : theme.spacing[4],
    // Kartu putih butuh garis tepi halus supaya tetap terbaca di atas canvas;
    // kartu pastel sudah punya kontras sendiri.
    borderWidth: variant === 'white' ? StyleSheet.hairlineWidth : 0,
    borderColor: theme.colors.borderSubtle,
    ...theme.elevation[elevated],
  };

  return (
    <View style={[cardStyle, style]} {...rest}>
      {children}
    </View>
  );
}
