import { cn } from '../../lib/cn.js';

/**
 * Path vektor monogram DD kanonis (viewBox 0 0 512 512).
 * Sumber kebenaran: `assets/brand/daydone-logo-master.svg`.
 */
export const DAYDONE_MONOGRAM_PATH =
  'M90 148h60c58 0 94 40 94 108s-36 108-94 108H90V148Zm44 44v128h16c34 0 50-24 50-64s-16-64-50-64h-16ZM268 148h60c58 0 94 40 94 108s-36 108-94 108h-60V148Zm44 44v128h16c34 0 50-24 50-64s-16-64-50-64h-16Z';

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
  /** Label aksesibilitas saat `decorative={false}`. Default: "Logo DayDone". */
  label?: string;
  className?: string;
}

/**
 * Komponen logo resmi DayDone (tile monogram DD) untuk antarmuka web.
 * Mengikuti token warna Light/Dark (`bg-logo-bg`, `border-logo-border`, `text-logo-ink`)
 * dan memakai path vektor kanonis tanpa ketergantungan font sistem.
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
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center border border-logo-border bg-logo-bg text-logo-ink',
        SIZE_CLASSES[size],
        className,
      )}
    >
      <svg
        viewBox="0 0 512 512"
        className="h-full w-full"
        aria-hidden="true"
        focusable="false"
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          d={DAYDONE_MONOGRAM_PATH}
        />
      </svg>
    </span>
  );
}
