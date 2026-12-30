import type { LogListItem } from '@daydone/shared';
import { ChevronRight, Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import { formatDateIndonesian, parseLocalDate } from '../../lib/date.js';
import { formatSnippetForCard } from '../../lib/log-list-params.js';
import { TagBadge } from '../tags/tag-badge.js';
import { Badge } from '../ui/badge.js';

interface LogCardProps {
  log: LogListItem;
  accentIndex?: number;
}

/** Jumlah badge tag yang ditampilkan di kartu; sisanya diringkas "+N". */
const MAX_VISIBLE_TAGS = 3;

const DATE_PILL_ACCENTS = [
  'border border-bento-amber-border bg-bento-amber text-bento-amber-ink',
  'border border-bento-sky-border bg-bento-sky text-bento-sky-ink',
  'border border-bento-lilac-border bg-bento-lilac text-bento-lilac-ink',
] as const;

export function LogCard({ log, accentIndex = 0 }: LogCardProps) {
  // Lacak URL yang gagal dimuat agar tidak terjadi infinite loop & otomatis pulih bila signed URL baru datang
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const thumbnailUrl = log.firstAttachmentThumbnailUrl;
  const imgFailed = Boolean(thumbnailUrl && failedUrl === thumbnailUrl);

  const parsedDate = parseLocalDate(log.date);
  const dayNumber = parsedDate.getDate();
  const shortMonth = formatDateIndonesian(log.date, { month: 'short' });
  const fullDateLabel = formatDateIndonesian(log.date);
  const formattedSnippet = formatSnippetForCard(log.descriptionSnippet);
  const datePillClass =
    DATE_PILL_ACCENTS[accentIndex % DATE_PILL_ACCENTS.length];
  // Data lama/cache tanpa `tags` tidak boleh membuat kartu crash.
  const tags = log.tags ?? [];
  const visibleTags = tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenTagCount = tags.length - visibleTags.length;

  return (
    <Link
      to={`/logs/${log.id}`}
      aria-label={`Buka logbook tanggal ${fullDateLabel}`}
      className="dd-card-elevated group flex flex-col justify-between gap-3.5 rounded-bento border border-border-subtle bg-card p-4 transition duration-200 hover:border-accent/60 hover:shadow-sm motion-safe:hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:flex-row sm:items-center sm:gap-4 sm:p-4.5"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-3.5">
        {/* Pastel Date Pill — cukup lebar & whitespace-nowrap agar "Teks Saja" / "5/5 Foto" tidak pernah terpotong */}
        <div
          aria-hidden="true"
          className={cn(
            'flex min-h-14 min-w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-ds-md px-2.5 py-1.5 text-center',
            datePillClass,
          )}
        >
          <span className="whitespace-nowrap font-display text-sm font-bold leading-none tabular-nums">
            {dayNumber} {shortMonth}
          </span>
          <span className="mt-1.5 whitespace-nowrap text-[10px] font-semibold leading-none opacity-90 tabular-nums">
            {log.attachmentCount > 0 ? `${log.attachmentCount}/5 Foto` : 'Teks Saja'}
          </span>
        </div>

        {/* Thumbnail Foto Pertama (jika ada lampiran) */}
        {log.attachmentCount > 0 && (
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-ds-md border border-border-subtle bg-surface-subtle">
            {thumbnailUrl && !imgFailed ? (
              <img
                src={thumbnailUrl}
                alt="Thumbnail lampiran"
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setFailedUrl(thumbnailUrl)}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted">
                <ImageIcon className="h-5 w-5" aria-hidden="true" />
              </div>
            )}
            {log.attachmentCount > 1 && (
              <span className="absolute bottom-1 right-1 rounded-ds-xs bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs tabular-nums">
                +{log.attachmentCount - 1}
              </span>
            )}
          </div>
        )}

        {/* Tanggal & Ringkasan Teks Murni */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-primary">
              {fullDateLabel}
            </span>
            {log.attachmentCount > 0 && (
              <Badge variant="neutral" className="whitespace-nowrap px-2.5 py-0.5 text-[11px] tabular-nums">
                <ImageIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{log.attachmentCount} Foto</span>
              </Badge>
            )}
          </div>

          <p className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-secondary">
            {formattedSnippet}
          </p>

          {/* Badge tag non-tautan: kartu ini sudah berupa <a>, dilarang menyarangkan tautan */}
          {visibleTags.length > 0 && (
            <ul aria-label="Tag logbook" className="mt-2 flex flex-wrap items-center gap-1.5">
              {visibleTags.map((tag) => (
                <li key={tag.id} className="max-w-full">
                  <TagBadge tag={tag} />
                </li>
              ))}
              {hiddenTagCount > 0 && (
                <li className="shrink-0">
                  <span
                    aria-label={`${hiddenTagCount} tag lainnya`}
                    className="inline-flex shrink-0 whitespace-nowrap items-center rounded-pill border border-border-default bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums"
                  >
                    +{hiddenTagCount}
                  </span>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>

      {/* CTA Pill Detail */}
      <div className="flex shrink-0 items-center justify-end border-t border-border-subtle pt-2.5 sm:border-t-0 sm:pt-0">
        <span className="inline-flex min-h-[38px] whitespace-nowrap items-center gap-1 rounded-pill border border-border-subtle bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-primary transition group-hover:border-selected-border group-hover:bg-selected-bg group-hover:text-selected-ink">
          <span>Detail</span>
          <ChevronRight
            className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
