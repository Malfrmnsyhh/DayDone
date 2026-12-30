import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/lib/theme-context';

/** Varian latar kartu Bento sesuai palet Soft Pastel / Tinted Dark. */
export type BentoVariant =
  | 'white'
  | 'hero'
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
 * Kartu dasar bergaya Soft Pastel Bento (Light) & Tinted Dark Elevation (Dark).
 *
 * Warna latar dan garis tepi diambil dari tema aktif, jadi kartu tetap
 * terpisah tegas saat digulir di Dark Mode tanpa bergantung pada bayangan gelap.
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
  const isDark = theme.scheme === 'dark';

  const surfaceByVariant: Record<
    BentoVariant,
    { background: string; border: string }
  > = {
    white: {
      background: theme.colors.card,
      border: theme.colors.borderSubtle,
    },
    hero: {
      background: theme.colors.heroBg,
      border: theme.colors.heroBorder,
    },
    periwinkle: {
      background: theme.colors.heroPeriwinkle,
      border: theme.colors.bentoPeriwinkleBorder,
    },
    amber: {
      background: theme.colors.bentoAmber,
      border: theme.colors.bentoAmberBorder,
    },
    sky: {
      background: theme.colors.bentoSky,
      border: theme.colors.bentoSkyBorder,
    },
    lilac: {
      background: theme.colors.bentoLilac,
      border: theme.colors.bentoLilacBorder,
    },
    emerald: {
      background: theme.colors.successBg,
      border: theme.colors.successBorder,
    },
    warning: {
      background: theme.colors.warningBg,
      border: theme.colors.warningBorder,
    },
    danger: {
      background: theme.colors.dangerBg,
      border: theme.colors.dangerBorder,
    },
  };

  const { background, border } = surfaceByVariant[variant];
  const needsBorder =
    isDark ||
    variant === 'white' ||
    variant === 'warning' ||
    variant === 'danger';

  const cardStyle: ViewStyle = {
    backgroundColor: background,
    borderRadius: theme.radius[rounded],
    padding: noPadding ? 0 : theme.spacing[4],
    borderWidth: needsBorder ? (isDark ? 1 : StyleSheet.hairlineWidth) : 0,
    borderColor: border,
    ...(isDark ? theme.elevation[0] : theme.elevation[elevated]),
  };

  return (
    <View style={[cardStyle, style]} {...rest}>
      {children}
    </View>
  );
}
