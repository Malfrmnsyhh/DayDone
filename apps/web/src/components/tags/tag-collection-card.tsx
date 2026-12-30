import type { TagColor, TagItem } from '@daydone/shared';
import { Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import { TAG_COLOR_CLASSES } from './tag-badge.js';

/** Maksimal kata kunci yang diringkas di kartu; sisanya "+N". */
const MAX_KEYWORDS_SHOWN = 4;

export interface TagCollectionCardProps {
  tag: TagItem;
  onEdit: (tag: TagItem) => void;
  onDelete: (tag: TagItem) => void;
}

const ACTION_CLASS =
  'relative z-10 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-pill border border-border-default bg-card px-3.5 py-2 text-xs font-semibold text-secondary transition hover:bg-surface-subtle hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card';

/**
 * Kartu koleksi satu tag (Soft Pastel Bento).
 * Pola "stretched link": hanya judul yang berupa <a>, lapisan `after:` membuat
 * seluruh kartu bisa diklik, sementara Ubah/Hapus berada di luar tautan
 * (tanpa elemen interaktif bersarang).
 */
export function TagCollectionCard({ tag, onEdit, onDelete }: TagCollectionCardProps) {
  const color = tag.color as TagColor;
  const shown = tag.keywords.slice(0, MAX_KEYWORDS_SHOWN);
  const hidden = tag.keywords.length - shown.length;

  return (
    <li className="dd-card-elevated relative flex flex-col overflow-hidden rounded-bento border border-border-subtle bg-card transition focus-within:ring-2 focus-within:ring-accent hover:border-accent/60 hover:shadow-sm">
      <div
        className={cn(
          'flex items-start justify-between gap-3 border-x-0 border-t-0 p-5',
          TAG_COLOR_CLASSES[color],
        )}
      >
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-bold leading-snug">
            <Link
              to={`/tags/${tag.id}`}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-hidden"
            >
              {tag.name}
            </Link>
          </h2>
          <p className="mt-0.5 text-[11px] font-medium opacity-85">/{tag.slug}</p>
        </div>
        <span
          data-testid="tag-log-count"
          className="shrink-0 rounded-pill border border-border-subtle/50 bg-pill-glass px-3 py-1 text-xs font-bold tabular-nums text-primary"
        >
          {tag.logCount} catatan
        </span>
      </div>

      <div className="flex-1 p-5 pt-4">
        {shown.length > 0 ? (
          <ul aria-label={`Kata kunci ${tag.name}`} className="flex flex-wrap gap-1.5">
            {shown.map((keyword) => (
              <li
                key={keyword}
                className="rounded-pill border border-border-default bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-secondary"
              >
                {keyword}
              </li>
            ))}
            {hidden > 0 && (
              <li className="rounded-pill px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted">
                +{hidden}
              </li>
            )}
          </ul>
        ) : (
          <p className="text-xs text-muted">
            Belum ada kata kunci — tag ini hanya dipakai manual.
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border-subtle px-5 py-3">
        <button
          type="button"
          onClick={() => onEdit(tag)}
          aria-label={`Ubah tag ${tag.name}`}
          className={ACTION_CLASS}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ubah</span>
        </button>
        <button
          type="button"
          onClick={() => onDelete(tag)}
          aria-label={`Hapus tag ${tag.name}`}
          className={cn(ACTION_CLASS, 'hover:border-danger-solid/30 hover:bg-danger-bg hover:text-danger-ink')}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hapus</span>
        </button>
      </div>
    </li>
  );
}
