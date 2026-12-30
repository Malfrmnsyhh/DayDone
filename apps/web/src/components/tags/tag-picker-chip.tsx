import type { TagColor, TagItem } from '@daydone/shared';
import { cn } from '../../lib/cn.js';
import { TAG_COLOR_CLASSES, TAG_DOT_CLASSES } from './tag-badge.js';

export interface TagPickerChipProps {
  tag: TagItem;
  selected: boolean;
  /** Terpilih karena auto-tag (bukan klik manual). */
  auto: boolean;
  /** Nonaktif karena batas tag per logbook tercapai. */
  disabled: boolean;
  onToggle: () => void;
}

/** Chip tag untuk TagPicker: tombol toggle `aria-pressed`, target sentuh 44px. */
export function TagPickerChip({
  tag,
  selected,
  auto,
  disabled,
  onToggle,
}: TagPickerChipProps) {
  const color = tag.color as TagColor;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (!disabled) onToggle();
      }}
      className={cn(
        'inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-pill border px-3.5 py-2 text-xs font-semibold transition',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
        selected
          ? cn('ring-1 ring-border-strong', TAG_COLOR_CLASSES[color])
          : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'h-2 w-2 shrink-0 rounded-full',
          selected ? TAG_DOT_CLASSES[color] : 'bg-muted',
        )}
      />
      <span className="truncate">{tag.name}</span>
      {selected && auto && (
        <span className="rounded-pill border border-border-subtle/50 bg-pill-glass px-1.5 py-0.5 text-[10px] font-bold text-primary">
          otomatis
        </span>
      )}
    </button>
  );
}
