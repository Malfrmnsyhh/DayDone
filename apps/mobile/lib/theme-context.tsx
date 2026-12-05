import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import {
  getTheme,
  parseThemeMode,
  resolveColorScheme,
  type ColorScheme,
  type Theme,
  type ThemeMode,
} from '@/constants/theme';

/** Kunci penyimpanan preferensi tema (bukan data rahasia, hanya preferensi). */
export const THEME_MODE_STORAGE_KEY = 'daydone_theme';

interface ThemeContextValue {
  /** Objek token tema yang sedang aktif. */
  theme: Theme;
  /** Pilihan pengguna: `light`, `dark`, atau `system`. */
  mode: ThemeMode;
  /** Skema efektif setelah `system` diterjemahkan ke tema OS. */
  scheme: ColorScheme;
  /** Tema yang sedang dilaporkan OS (untuk ditampilkan di Pengaturan). */
  systemScheme: ColorScheme;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  // Muat preferensi tersimpan sekali saat mount. Kegagalan baca tidak boleh
  // membuat aplikasi gagal render, jadi cukup pakai default `system`.
  useEffect(() => {
    let isMounted = true;

    SecureStore.getItemAsync(THEME_MODE_STORAGE_KEY)
      .then((stored) => {
        if (isMounted && stored) {
          setModeState(parseThemeMode(stored));
        }
      })
      .catch(() => {
        // Abaikan: tetap pakai mode `system`.
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    SecureStore.setItemAsync(THEME_MODE_STORAGE_KEY, next).catch(() => {
      // Abaikan: preferensi tetap berlaku untuk sesi ini.
    });
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const systemScheme: ColorScheme =
      systemColorScheme === 'dark' ? 'dark' : 'light';
    const scheme = resolveColorScheme(mode, systemScheme);

    return {
      theme: getTheme(scheme),
      mode,
      scheme,
      systemScheme,
      setMode,
    };
  }, [mode, setMode, systemColorScheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

/**
 * Mengambil tema aktif. Dipakai komponen untuk menyusun `StyleSheet` dinamis.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme harus dipakai di dalam <ThemeProvider>');
  }

  return context;
}
