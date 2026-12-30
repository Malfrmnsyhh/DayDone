import type { TagColor } from "@daydone/shared";
import type { ThemeColors } from "../constants/theme";

/**
 * Pemetaan 5 `TAG_COLORS` ke token tema FigCraft (sama dengan web).
 * Latar pastel + teks `primary`, kecuali `emerald` yang memakai token status
 * `success*` karena tidak ada token `bentoEmerald`.
 * Modul murni: tanpa `react-native`, bisa diuji di Node.
 */
export interface TagColorTokens {
  /** Latar pill/kartu. */
  background: string;
  /** Garis tepi bertinta agar permukaan tetap tajam di Dark Mode. */
  border: string;
  /** Teks di atas `background` (kontras WCAG AA). */
  ink: string;
  /** Titik indikator kecil. */
  dot: string;
}

export function getTagColorTokens(
  color: string,
  colors: ThemeColors,
): TagColorTokens {
  switch (color as TagColor) {
    case "amber":
      return {
        background: colors.bentoAmber,
        border: colors.bentoAmberBorder,
        ink: colors.bentoAmberInk,
        dot: colors.warningSolid,
      };
    case "sky":
      return {
        background: colors.bentoSky,
        border: colors.bentoSkyBorder,
        ink: colors.bentoSkyInk,
        dot: colors.bentoSkyBorder,
      };
    case "lilac":
      return {
        background: colors.bentoLilac,
        border: colors.bentoLilacBorder,
        ink: colors.bentoLilacInk,
        dot: colors.bentoLilacBorder,
      };
    case "emerald":
      return {
        background: colors.successBg,
        border: colors.successBorder,
        ink: colors.successInk,
        dot: colors.successSolid,
      };
    case "periwinkle":
    default:
      // Warna tak dikenal jatuh ke periwinkle.
      return {
        background: colors.heroPeriwinkle,
        border: colors.bentoPeriwinkleBorder,
        ink: colors.bentoPeriwinkleInk,
        dot: colors.accent,
      };
  }
}

export const TAG_COLOR_LABELS: Record<TagColor, string> = {
  periwinkle: "Periwinkle",
  amber: "Amber",
  sky: "Sky",
  lilac: "Lilac",
  emerald: "Emerald",
};
