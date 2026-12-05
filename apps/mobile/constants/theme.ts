/**
 * DayDone Design System v2.0 — token FigCraft untuk React Native.
 *
 * Nilai di sini adalah terjemahan 1:1 dari token web di `apps/web/src/index.css`
 * (Light + 27 override Dark). Web adalah sumber kebenaran nilainya; file ini
 * hanya memindahkannya ke bentuk objek JS karena React Native tidak punya
 * CSS custom property.
 *
 * Modul ini sengaja TIDAK mengimpor apa pun dari `react-native` supaya bisa
 * diuji sebagai logika murni di Node (lihat `lib/theme.spec.ts`).
 */

/** Skema warna efektif yang sedang dipakai layar. */
export type ColorScheme = 'light' | 'dark';

/** Pilihan pengguna di layar Pengaturan. `system` mengikuti tema OS. */
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
  // Surfaces & Ink
  canvas: string;
  card: string;
  surfaceSubtle: string;
  dock: string;
  dockActive: string;
  pillGlass: string;
  primary: string;
  secondary: string;
  muted: string;
  inverse: string;
  /**
   * Tinta di atas tombol berwarna solid (danger/emerald/accent). Selalu putih
   * di kedua tema, karena `inverse` menjadi gelap di Dark Mode dan akan
   * kehilangan kontras di atas warna solid tersebut.
   */
  onSolid: string;

  // Borders
  borderSubtle: string;
  borderDefault: string;
  borderStrong: string;

  // Brand & Hero
  heroPeriwinkle: string;
  accent: string;

  // Pastel Bento
  bentoAmber: string;
  bentoSky: string;
  bentoLilac: string;

  // Semantic status (Google Drive & sistem)
  successBg: string;
  successInk: string;
  successSolid: string;
  warningBg: string;
  warningInk: string;
  warningSolid: string;
  dangerBg: string;
  dangerInk: string;
  dangerSolid: string;
}

/** Theme · Light */
export const lightColors: ThemeColors = {
  canvas: '#F8F9FC',
  card: '#FFFFFF',
  surfaceSubtle: '#F1F3F8',
  dock: '#111827',
  dockActive: '#FFFFFF',
  pillGlass: 'rgba(255, 255, 255, 0.75)',
  primary: '#111827',
  secondary: '#374151',
  muted: '#4B5563',
  inverse: '#FFFFFF',
  onSolid: '#FFFFFF',

  borderSubtle: '#E5E7EB',
  borderDefault: '#D1D5DB',
  borderStrong: '#111827',

  heroPeriwinkle: '#B8AAFF',
  accent: '#5B4AD6',

  bentoAmber: '#FFC266',
  bentoSky: '#ADD3FF',
  bentoLilac: '#F6B0EA',

  successBg: '#D1FAE5',
  successInk: '#065F46',
  successSolid: '#047857',
  warningBg: '#FEF3C7',
  warningInk: '#78350F',
  warningSolid: '#B45309',
  dangerBg: '#FEE2E2',
  dangerInk: '#991B1B',
  dangerSolid: '#B91C1C',
};

/** Theme · Dark (27 override) */
export const darkColors: ThemeColors = {
  canvas: '#0B0F19',
  card: '#161B26',
  surfaceSubtle: '#1F2636',
  dock: '#F8FAFC',
  dockActive: '#111827',
  pillGlass: 'rgba(15, 23, 42, 0.72)',
  primary: '#F8FAFC',
  secondary: '#CBD5E1',
  muted: '#94A3B8',
  inverse: '#111827',
  onSolid: '#FFFFFF',

  borderSubtle: '#273043',
  borderDefault: '#374151',
  borderStrong: '#F8FAFC',

  heroPeriwinkle: '#3B3178',
  accent: '#8B7CF6',

  bentoAmber: '#5A3B12',
  bentoSky: '#18385C',
  bentoLilac: '#54214C',

  successBg: '#064E3B',
  successInk: '#6EE7B7',
  successSolid: '#10B981',
  warningBg: '#523107',
  warningInk: '#FCD34D',
  warningSolid: '#F59E0B',
  dangerBg: '#5B1418',
  dangerInk: '#FCA5A5',
  dangerSolid: '#EF4444',
};

/** Radius konsentris (6 token). */
export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  bento: 24,
  hero: 28,
  pill: 999,
} as const;

/** Skala spacing 8pt + micro 4pt (8 token). */
export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
} as const;

/**
 * Nama keluarga font sesuai yang didaftarkan `useFonts()` di `app/_layout.tsx`.
 * Di React Native, berat font dipilih lewat `fontFamily`, bukan `fontWeight`.
 */
export const fontFamily = {
  displaySemiBold: 'Poppins_600SemiBold',
  displayBold: 'Poppins_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

/** 5 skala tipografi. `lineHeight` memakai angka absolut (wajib di RN). */
export const typography = {
  display: { fontFamily: fontFamily.displayBold, fontSize: 28, lineHeight: 36 },
  title: {
    fontFamily: fontFamily.displaySemiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  body: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16 },
} as const;

/**
 * 4 level elevasi. Android memakai `elevation`, iOS memakai properti shadow*,
 * jadi keduanya disertakan agar satu objek bisa dipakai lintas platform.
 */
export const elevation = {
  0: {
    elevation: 0,
    shadowColor: 'transparent',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
  1: {
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  2: {
    elevation: 6,
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  3: {
    elevation: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
} as const;

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  radius: typeof radius;
  spacing: typeof spacing;
  fontFamily: typeof fontFamily;
  typography: typeof typography;
  elevation: typeof elevation;
}

export const lightTheme: Theme = {
  scheme: 'light',
  colors: lightColors,
  radius,
  spacing,
  fontFamily,
  typography,
  elevation,
};

export const darkTheme: Theme = {
  scheme: 'dark',
  colors: darkColors,
  radius,
  spacing,
  fontFamily,
  typography,
  elevation,
};

/** Mengambil objek tema lengkap dari skema warna efektif. */
export function getTheme(scheme: ColorScheme): Theme {
  return scheme === 'dark' ? darkTheme : lightTheme;
}

/**
 * Menentukan skema warna efektif dari pilihan pengguna dan tema OS.
 * Mode `system` mengikuti OS; bila OS tidak melaporkan apa pun, jatuh ke light.
 */
export function resolveColorScheme(
  mode: ThemeMode,
  systemScheme: ColorScheme | null | undefined,
): ColorScheme {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

/** Mengubah nilai tersimpan menjadi `ThemeMode` yang sah (default `system`). */
export function parseThemeMode(value: string | null | undefined): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system'
    ? value
    : 'system';
}
