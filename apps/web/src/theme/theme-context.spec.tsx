import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  ThemeProvider,
  useTheme,
} from './theme-context.js';

function ThemeConsumer() {
  const { theme, resolvedTheme, isDark, setTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <span data-testid="resolved-value">{resolvedTheme}</span>
      <span data-testid="is-dark">{String(isDark)}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle Theme
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        Set Dark
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        Set Light
      </button>
      <button type="button" onClick={() => setTheme('system')}>
        Set System
      </button>
    </div>
  );
}

describe('ThemeProvider & useTheme', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menggunakan mode light secara default tanpa atribut data-theme="Dark"', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    expect(screen.getByTestId('is-dark')).toHaveTextContent('false');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('mengubah atribut data-theme="Dark" dan menyimpan ke localStorage saat toggleTheme dipanggil', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Theme' }));

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
    expect(screen.getByTestId('is-dark')).toHaveTextContent('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('Dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    // Toggle kembali ke light
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Theme' }));

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('memulihkan mode dark dari localStorage saat mount awal', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('Dark');
  });

  it('tetap berjalan aman dengan fallback light ketika localStorage melempar error', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    expect(() =>
      fireEvent.click(screen.getByRole('button', { name: 'Set Dark' })),
    ).not.toThrow();
    expect(document.documentElement.getAttribute('data-theme')).toBe('Dark');
  });

  it('melempar error yang jelas bila useTheme dipakai di luar ThemeProvider', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<ThemeConsumer />)).toThrow(
      'useTheme harus digunakan di dalam ThemeProvider',
    );

    consoleSpy.mockRestore();
  });

  it('mendukung mode system dan bereaksi real-time terhadap prefers-color-scheme', () => {
    let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;
    let matchesDark = true;

    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        get matches() {
          return matchesDark;
        },
        media: '(prefers-color-scheme: dark)',
        addEventListener: (_event: string, cb: (e: MediaQueryListEvent) => void) => {
          mediaListener = cb;
        },
        removeEventListener: vi.fn(),
      })),
    );

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Set System' }));
    expect(screen.getByTestId('theme-value')).toHaveTextContent('system');
    expect(screen.getByTestId('resolved-value')).toHaveTextContent('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('Dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');

    // OS berpindah ke light -> UI otomatis ikut light saat mode = system
    matchesDark = false;
    act(() => {
      mediaListener?.({ matches: false } as MediaQueryListEvent);
    });
    expect(screen.getByTestId('resolved-value')).toHaveTextContent('light');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();

    vi.unstubAllGlobals();
  });

  it('menyinkronkan perubahan tema lintas tab melalui event storage', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: THEME_STORAGE_KEY,
          newValue: 'dark',
        }),
      );
    });

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('Dark');
  });
});
