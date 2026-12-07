import { MAX_TAGS_PER_LOG, matchAutoTags, type TagItem } from '@daydone/shared';
import { Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TagPickerChip } from './tag-picker-chip.js';
import { computeTagSelection, sameIds } from './tag-picker-logic.js';

export interface TagPickerProps {
  tags: readonly TagItem[];
  /** Pilihan saat ini (kontrol penuh dari form). */
  value: readonly string[];
  onChange: (ids: string[]) => void;
  /** Deskripsi logbook yang sedang diketik, sumber auto-tag. */
  description: string;
  /**
   * `auto`  (mode buat): auto-tag real-time + dismissedIds.
   * `manual` (mode edit): tag awal tidak ditimpa; ada tombol "Deteksi Otomatis".
   */
  mode: 'auto' | 'manual';
  /** Pilihan manual awal pada mode auto (mis. dari ?tagId=). */
  initialManualIds?: readonly string[];
}

export function TagPicker({
  tags,
  value,
  onChange,
  description,
  mode,
  initialManualIds = [],
}: TagPickerProps) {
  const [manualIds, setManualIds] = useState<string[]>([...initialManualIds]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const candidates = useMemo(
    () =>
      tags.map((tag) => ({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        keywords: tag.keywords,
      })),
    [tags],
  );
  const autoIds = useMemo(
    () => matchAutoTags(description, candidates, MAX_TAGS_PER_LOG),
    [description, candidates],
  );

  // Mode auto: sinkronkan pilihan akhir ke form setiap deskripsi/pilihan berubah.
  useEffect(() => {
    if (mode !== 'auto') return;
    const next = computeTagSelection({ manualIds, dismissedIds, autoIds });
    if (!sameIds(next, value)) onChangeRef.current(next);
    // `value` sengaja bukan dependensi: efek inilah yang menulis nilainya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, manualIds, dismissedIds, autoIds]);

  const selected = new Set(value);
  const isFull = value.length >= MAX_TAGS_PER_LOG;
  const autoSet = new Set(autoIds.filter((id) => !dismissedIds.has(id)));

  const toggle = (id: string) => {
    if (selected.has(id)) {
      if (mode === 'auto') {
        // Uncheck eksplisit: lepas dan jangan dicentang otomatis lagi.
        setManualIds((prev) => prev.filter((x) => x !== id));
        setDismissedIds((prev) => new Set(prev).add(id));
      } else {
        onChange(value.filter((x) => x !== id));
      }
      return;
    }
    if (isFull) return;
    if (mode === 'auto') {
      setDismissedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setManualIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    } else {
      onChange([...value, id]);
    }
  };

  const redetect = () => {
    if (mode === 'auto') {
      setDismissedIds(new Set());
    } else {
      onChange(autoIds);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">
          Tag
        </h3>
        <div className="flex items-center gap-2">
          <span
            aria-live="polite"
            className="text-[11px] font-semibold tabular-nums text-muted"
          >
            {value.length}/{MAX_TAGS_PER_LOG} tag dipilih
          </span>
          <button
            type="button"
            onClick={redetect}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-pill border border-border-default bg-card px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{mode === 'auto' ? 'Deteksi Ulang' : 'Deteksi Otomatis'}</span>
          </button>
        </div>
      </div>

      {tags.length === 0 ? (
        <p className="rounded-ds-md border border-dashed border-border-default p-4 text-xs text-muted">
          Belum ada tag. Buat tag di menu Tag &amp; Kategori agar catatan bisa
          dikelompokkan otomatis.
        </p>
      ) : (
        <div role="group" aria-label="Pilih tag logbook" className="flex flex-wrap gap-2">
          {tags.map((tag) => {
            const isSelected = selected.has(tag.id);
            return (
              <TagPickerChip
                key={tag.id}
                tag={tag}
                selected={isSelected}
                auto={isSelected && autoSet.has(tag.id) && !manualIds.includes(tag.id)}
                disabled={!isSelected && isFull}
                onToggle={() => toggle(tag.id)}
              />
            );
          })}
        </div>
      )}

      {isFull && (
        <p className="text-[11px] font-medium text-warning-ink">
          Maksimal {MAX_TAGS_PER_LOG} tag — lepas salah satu untuk memilih yang lain.
        </p>
      )}
    </div>
  );
}
