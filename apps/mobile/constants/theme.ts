/**
 * DayDone Design System v2.1 — token tema lintas platform untuk React Native.
 *
 * Nilai di sini adalah terjemahan 1:1 dari token web di `apps/web/src/index.css`
 * (Light + Dark redesign). Web adalah sumber kebenaran nilainya; file ini
 * memindahkannya ke bentuk objek JS agar mobile dan web tidak pernah drift
 * secara semantik.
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
  /** Tinta untuk elemen nonaktif/tanggal mendatang yang tetap terbaca. */
  disabledInk: string;
  inverse: string;
  /**
   * Tinta putih di atas warna solid gelap-aman (mis. primary CTA & danger).
   */
  onSolid: string;

  // Action, Selected State & Brand Logo (terpisah secara semantik)
  actionPrimaryBg: string;
  actionPrimaryInk: string;
  selectedBg: string;
  selectedInk: string;
  selectedBorder: string;
  logoBg: string;
  logoInk: string;
  logoBorder: string;

  // Borders
  borderSubtle: string;
  borderDefault: string;
  borderStrong: string;

  // Brand & Hero
  heroBg: string;
  heroBorder: string;
  heroPeriwinkle: string;
  bentoPeriwinkleBorder: string;
  bentoPeriwinkleInk: string;
  accent: string;

  // Pastel / Tinted Bento
  bentoAmber: string;
  bentoAmberBorder: string;
  bentoAmberInk: string;
  bentoSky: string;
  bentoSkyBorder: string;
  bentoSkyInk: string;
  bentoLilac: string;
  bentoLilacBorder: string;
  bentoLilacInk: string;

  // Unified Calendar Today
  calendarTodayBg: string;
  calendarTodayBorder: string;
  calendarTodayInk: string;

  // Semantic status (Google Drive & sistem)
  successBg: string;
  successBorder: string;
  successInk: string;
  successSolid: string;
  successSolidInk: string;
  warningBg: string;
  warningBorder: string;
  warningInk: string;
  warningSolid: string;
  warningSolidInk: string;
  dangerBg: string;
  dangerBorder: string;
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
  disabledInk: '#5B6472',
  inverse: '#FFFFFF',
  onSolid: '#FFFFFF',

  actionPrimaryBg: '#111827',
  actionPrimaryInk: '#FFFFFF',
  selectedBg: '#111827',
  selectedInk: '#FFFFFF',
  selectedBorder: '#111827',
  logoBg: '#111827',
  logoInk: '#FFFFFF',
  logoBorder: '#111827',

  borderSubtle: '#E5E7EB',
  borderDefault: '#D1D5DB',
  borderStrong: '#111827',

  heroBg: '#B8AAFF',
  heroBorder: '#A393F5',
  heroPeriwinkle: '#B8AAFF',
  bentoPeriwinkleBorder: '#9F8FF5',
  bentoPeriwinkleInk: '#111827',
  accent: '#5B4AD6',

  bentoAmber: '#FFC266',
  bentoAmberBorder: '#E5A23C',
  bentoAmberInk: '#111827',
  bentoSky: '#ADD3FF',
  bentoSkyBorder: '#7EB7FA',
  bentoSkyInk: '#111827',
  bentoLilac: '#F6B0EA',
  bentoLilacBorder: '#DE85CF',
  bentoLilacInk: '#111827',

  calendarTodayBg: '#EDE9FE',
  calendarTodayBorder: '#5B4AD6',
  calendarTodayInk: '#111827',

  successBg: '#D1FAE5',
  successBorder: '#6EE7B7',
  successInk: '#065F46',
  successSolid: '#047857',
  successSolidInk: '#FFFFFF',
  warningBg: '#FEF3C7',
  warningBorder: '#D97706',
  warningInk: '#78350F',
  warningSolid: '#B45309',
  warningSolidInk: '#FFFFFF',
  dangerBg: '#FEE2E2',
  dangerBorder: '#F87171',
  dangerInk: '#991B1B',
  dangerSolid: '#B91C1C',
};

/** Theme · Dark — Redesigned calm dark surfaces, action vs selected separation, tinted bento */
export const darkColors: ThemeColors = {
  canvas: '#090D16',
  card: '#121826',
  surfaceSubtle: '#1A2234',
  dock: '#181F30',
  dockActive: '#241E46',
  pillGlass: 'rgba(15, 23, 42, 0.55)',
  primary: '#F1F5F9',
  secondary: '#CBD5E1',
  muted: '#9FB0C7',
  disabledInk: '#8A9BB3',
  inverse: '#0F172A',
  onSolid: '#FFFFFF',

  actionPrimaryBg: '#6352DF',
  actionPrimaryInk: '#FFFFFF',
  selectedBg: '#241E46',
  selectedInk: '#EDE9FE',
  selectedBorder: '#8B7CF6',
  logoBg: '#231D4B',
  logoInk: '#EDE9FE',
  logoBorder: '#6352DF',

  borderSubtle: '#263147',
  borderDefault: '#364461',
  borderStrong: '#C4B5FD',

  heroBg: '#191636',
  heroBorder: '#43388A',
  heroPeriwinkle: '#221E3D',
  bentoPeriwinkleBorder: '#5B4EC2',
  bentoPeriwinkleInk: '#DDD6FE',
  accent: '#9D8FFF',

  bentoAmber: '#2A2116',
  bentoAmberBorder: '#8A6220',
  bentoAmberInk: '#FDE68A',
  bentoSky: '#152438',
  bentoSkyBorder: '#2D649E',
  bentoSkyInk: '#BAE6FD',
  bentoLilac: '#2B1B30',
  bentoLilacBorder: '#8A4886',
  bentoLilacInk: '#F5D0FE',

  calendarTodayBg: '#241E46',
  calendarTodayBorder: '#9D8FFF',
  calendarTodayInk: '#EDE9FE',

  successBg: '#102922',
  successBorder: '#1E6B52',
  successInk: '#6EE7B7',
  successSolid: '#10B981',
  successSolidInk: '#0F172A',
  warningBg: '#2A2013',
  warningBorder: '#B47B1E',
  warningInk: '#FDE68A',
  warningSolid: '#F59E0B',
  warningSolidInk: '#0F172A',
  dangerBg: '#2E161B',
  dangerBorder: '#9F3340',
  dangerInk: '#FECACA',
  dangerSolid: '#DC2626',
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
