import type { TagColor } from '@daydone/shared';
import { cn } from '../../lib/cn.js';
import { TAG_COLOR_CLASSES, TAG_COLOR_LABELS } from './tag-badge.js';

export interface TagColorPickerProps {
  colors: readonly TagColor[];
  value: TagColor;
  onChange: (color: TagColor) => void;
}

/** Pemilih 5 warna pastel sebagai radiogroup (target sentuh min. 44px). */
export function TagColorPicker({ colors, value, onChange }: TagColorPickerProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-bold uppercase tracking-wider text-secondary">
        Warna
      </legend>
      <div role="radiogroup" aria-label="Warna tag" className="flex flex-wrap gap-2">
        {colors.map((option) => {
          const selected = option === value;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={TAG_COLOR_LABELS[option]}
              onClick={() => onChange(option)}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-pill px-3 text-xs font-semibold transition',
                'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                TAG_COLOR_CLASSES[option],
                selected
                  ? 'ring-2 ring-border-strong ring-offset-2 ring-offset-card'
                  : 'opacity-80 hover:opacity-100',
              )}
            >
              {TAG_COLOR_LABELS[option]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
