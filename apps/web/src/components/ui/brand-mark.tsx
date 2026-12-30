import daydoneLogoMark from '../../assets/daydone-logo-mark.png';
import { cn } from '../../lib/cn.js';

export type BrandMarkSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<BrandMarkSize, string> = {
  sm: 'h-9 w-9 rounded-ds-sm shadow-xs',
  md: 'h-10 w-10 rounded-ds-md shadow-xs',
  lg: 'h-11 w-11 rounded-ds-md shadow-xs',
  xl: 'h-12 w-12 rounded-ds-md shadow-sm',
};

export interface BrandMarkProps {
  /** Ukuran tile logo: sm (36px), md (40px), lg (44px), xl (48px). */
  size?: BrandMarkSize;
  /**
   * True bila logo berdampingan dengan teks "DayDone" agar screen reader tidak
   * membacanya berulang. Set false bila logo berdiri sendiri (mis. LoadingScreen).
   */
  decorative?: boolean;
  /** Teks alternatif saat `decorative={false}`. Default: "Logo DayDone". */
  label?: string;
  className?: string;
}

/**
 * Komponen logo resmi DayDone untuk antarmuka web.
 * Menampilkan mark caret/A biru turunan asset Android (`apps/mobile/assets/images/`)
 * di dalam tile adaptif Light (`#E6F4FE`) & Dark (`#13233A`) agar tetap terbaca jelas.
 */
export function BrandMark({
  size = 'md',
  decorative = true,
  label = 'Logo DayDone',
  className,
}: BrandMarkProps) {
  return (
    <span
      data-slot="brand-mark"
      data-testid="brand-mark"
      aria-hidden={decorative ? true : undefined}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center overflow-hidden border border-brand-tile-border bg-brand-tile-bg',
        SIZE_CLASSES[size],
        className,
      )}
    >
      <img
        src={daydoneLogoMark}
        alt={decorative ? '' : label}
        aria-hidden={decorative ? true : undefined}
        draggable={false}
        decoding="async"
        className="h-full w-full object-contain"
      />
    </span>
  );
}
