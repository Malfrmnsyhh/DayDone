import type { TagColor, TagSummary } from '@daydone/shared';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';

/**
 * Pemetaan 5 `TAG_COLORS` ke token semantik bento (pastel di Light, tinted dark
 * surface + border + bright tinted ink di Dark). `emerald` memakai token `success-*`.
 */
export const TAG_COLOR_CLASSES: Record<TagColor, string> = {
  periwinkle:
    'border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink',
  amber:
    'border border-bento-amber-border bg-bento-amber text-bento-amber-ink',
  sky: 'border border-bento-sky-border bg-bento-sky text-bento-sky-ink',
  lilac:
    'border border-bento-lilac-border bg-bento-lilac text-bento-lilac-ink',
  emerald: 'border border-success-border bg-success-bg text-success-ink',
};

/** Warna titik/indikator (kontras kuat terhadap latar pastel maupun tinted dark). */
export const TAG_DOT_CLASSES: Record<TagColor, string> = {
  periwinkle: 'bg-accent',
  amber: 'bg-warning-solid',
  sky: 'bg-bento-sky-border',
  lilac: 'bg-bento-lilac-border',
  emerald: 'bg-success-solid',
};

export const TAG_COLOR_LABELS: Record<TagColor, string> = {
  periwinkle: 'Periwinkle',
  amber: 'Amber',
  sky: 'Sky',
  lilac: 'Lilac',
  emerald: 'Emerald',
};

export interface TagBadgeProps {
  tag: Pick<TagSummary, 'id' | 'name' | 'color'>;
  size?: 'sm' | 'md';
  /** Bila diisi, badge menjadi tautan (hanya pakai di luar elemen tautan lain). */
  to?: string;
  className?: string;
}

/**
 * Pill pastel tag. Tanpa `to` dirender `<span>` (aman di dalam kartu tautan);
 * dengan `to` dirender `<Link>`.
 */
export function TagBadge({ tag, size = 'sm', to, className }: TagBadgeProps) {
  const classes = cn(
    'inline-flex max-w-full items-center gap-1.5 rounded-pill font-semibold leading-tight',
    size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
    TAG_COLOR_CLASSES[tag.color] ?? TAG_COLOR_CLASSES.periwinkle,
    className,
  );

  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          TAG_DOT_CLASSES[tag.color] ?? TAG_DOT_CLASSES.periwinkle,
        )}
      />
      <span className="truncate">{tag.name}</span>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        data-testid="tag-badge"
        aria-label={`Buka koleksi tag ${tag.name}`}
        className={cn(
          classes,
          'transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <span data-testid="tag-badge" className={classes}>
      {content}
    </span>
  );
}
