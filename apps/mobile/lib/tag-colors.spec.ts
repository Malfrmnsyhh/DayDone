import { describe, expect, it } from "vitest";
import { TAG_COLORS } from "@daydone/shared";
import { darkColors, lightColors } from "../constants/theme";
import { getTagColorTokens } from "./tag-colors";

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("getTagColorTokens", () => {
  it("memetakan kelima warna ke token tema Light", () => {
    expect(getTagColorTokens("periwinkle", lightColors)).toEqual({
      background: lightColors.heroPeriwinkle,
      border: lightColors.bentoPeriwinkleBorder,
      ink: lightColors.bentoPeriwinkleInk,
      dot: lightColors.accent,
    });
    expect(getTagColorTokens("amber", lightColors).background).toBe(
      lightColors.bentoAmber,
    );
    expect(getTagColorTokens("sky", lightColors).background).toBe(
      lightColors.bentoSky,
    );
    expect(getTagColorTokens("lilac", lightColors).background).toBe(
      lightColors.bentoLilac,
    );
  });

  it("emerald memakai successBg/successBorder/successInk di Light dan Dark", () => {
    for (const colors of [lightColors, darkColors]) {
      expect(getTagColorTokens("emerald", colors)).toEqual({
        background: colors.successBg,
        border: colors.successBorder,
        ink: colors.successInk,
        dot: colors.successSolid,
      });
    }
  });

  it("mengikuti tema Dark dengan tinted surface dan tinted ink", () => {
    expect(getTagColorTokens("amber", darkColors)).toEqual({
      background: darkColors.bentoAmber,
      border: darkColors.bentoAmberBorder,
      ink: darkColors.bentoAmberInk,
      dot: darkColors.warningSolid,
    });
  });

  it("warna tak dikenal jatuh ke periwinkle", () => {
    expect(getTagColorTokens("neon", lightColors)).toEqual(
      getTagColorTokens("periwinkle", lightColors),
    );
  });

  it("kontras teks terhadap latar minimal 4.5:1 untuk 5 warna x 2 tema", () => {
    for (const colors of [lightColors, darkColors]) {
      for (const color of TAG_COLORS) {
        const t = getTagColorTokens(color, colors);
        expect(contrast(t.ink, t.background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
