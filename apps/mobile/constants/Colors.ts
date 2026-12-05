import { darkColors, lightColors } from './theme';

/**
 * Jembatan kompatibilitas untuk komponen sisa template Expo
 * (`components/Themed.tsx`, `app/(tabs)/_layout.tsx`).
 *
 * Nilainya sekarang diturunkan dari token FigCraft di `theme.ts` supaya tidak
 * ada dua sumber warna yang bisa berbeda. Kode baru sebaiknya memakai
 * `useTheme()` dari `@/lib/theme-context`, bukan objek ini.
 */
export default {
  light: {
    text: lightColors.primary,
    background: lightColors.canvas,
    tint: lightColors.accent,
    tabIconDefault: lightColors.muted,
    tabIconSelected: lightColors.accent,
  },
  dark: {
    text: darkColors.primary,
    background: darkColors.canvas,
    tint: darkColors.accent,
    tabIconDefault: darkColors.muted,
    tabIconSelected: darkColors.accent,
  },
};
