import { describe, expect, it } from 'vitest';
import appConfig from '../app.json';
import { darkColors, lightColors } from '../constants/theme';

describe('Konfigurasi brand & asset mobile DayDone (app.json)', () => {
  it('mereferensikan seluruh file ikon, adaptive icon, splash, dan favicon DayDone', () => {
    expect(appConfig.expo.icon).toBe('./assets/images/icon.png');
    expect(appConfig.expo.android.adaptiveIcon.foregroundImage).toBe(
      './assets/images/android-icon-foreground.png',
    );
    expect(appConfig.expo.android.adaptiveIcon.backgroundImage).toBe(
      './assets/images/android-icon-background.png',
    );
    expect(appConfig.expo.android.adaptiveIcon.monochromeImage).toBe(
      './assets/images/android-icon-monochrome.png',
    );
    expect(appConfig.expo.web.favicon).toBe('./assets/images/favicon.png');
  });

  it('warna adaptive icon & splash screen selaras dengan token brand DayDone (bukan warna template Expo)', () => {
    expect(appConfig.expo.android.adaptiveIcon.backgroundColor).not.toBe('#E6F4FE');
    expect(appConfig.expo.android.adaptiveIcon.backgroundColor).toBe(lightColors.accent);

    const splashPlugin = appConfig.expo.plugins.find(
      (entry) => Array.isArray(entry) && entry[0] === 'expo-splash-screen',
    );
    expect(Array.isArray(splashPlugin)).toBe(true);

    const splashOptions = (splashPlugin as unknown[])[1] as {
      image: string;
      backgroundColor: string;
      dark?: { image?: string; backgroundColor?: string };
    };
    expect(splashOptions.image).toBe('./assets/images/splash-icon.png');
    expect(splashOptions.backgroundColor).toBe(lightColors.canvas);
    expect(splashOptions.dark?.image).toBe('./assets/images/splash-icon.png');
    expect(splashOptions.dark?.backgroundColor).toBe(darkColors.canvas);
  });

  it('tidak mengubah package ID, bundleIdentifier, scheme, atau izin Android aplikasi', () => {
    expect(appConfig.expo.ios.bundleIdentifier).toBe('app.daydone.mobile');
    expect(appConfig.expo.android.package).toBe('app.daydone.mobile');
    expect(appConfig.expo.scheme).toBe('daydone');
    expect(appConfig.expo.android.permissions).toEqual([
      'android.permission.CAMERA',
      'android.permission.READ_MEDIA_IMAGES',
    ]);
  });
});
