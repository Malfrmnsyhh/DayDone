import type { CalendarDayEvaluation } from '@daydone/shared';
import { ArrowRight, CheckCircle2, Flame, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLogByDate } from '../../api/logs.js';
import { useAuth } from '../../auth/auth-context.js';
import {
  formatDateIndonesian,
  getTodayLocalDateString,
} from '../../lib/date.js';
import { CALENDAR_STATUS_VISUAL_META } from '../calendar/calendar-status-meta.js';
import { CardSkeleton } from '../common/loading-skeleton.js';
import { Badge } from '../ui/badge.js';
import { buttonVariants } from '../ui/button.js';
import { Card } from '../ui/card.js';

interface TodayCardProps {
  streakDays?: number;
  /** Konteks Kalender Magang untuk hari ini (opsional; bila null memakai tampilan bawaan). */
  todayCalendarStatus?: CalendarDayEvaluation | null;
}

export function TodayCard({
  streakDays = 0,
  todayCalendarStatus = null,
}: TodayCardProps) {
  const { user } = useAuth();
  const today = getTodayLocalDateString();
  const { data: todayLog, isLoading } = useLogByDate(today);

  if (isLoading) {
    return <CardSkeleton />;
  }

  const driveLabel =
    user?.driveStatus === 'CONNECTED'
      ? 'Drive Terhubung'
      : user?.driveStatus === 'NEEDS_RECONNECT'
        ? 'Drive Perlu Rekoneksi'
        : 'Drive Belum Terhubung';

  const statusMeta = todayCalendarStatus?.status
    ? CALENDAR_STATUS_VISUAL_META[todayCalendarStatus.status]
    : null;

  const calendarContextBadge = todayCalendarStatus
    ? statusMeta
      ? `${statusMeta.label}${todayCalendarStatus.isRequired ? ' · Wajib Logbook' : ' · Tidak Wajib'}`
      : !todayCalendarStatus.inPeriod
        ? 'Di Luar Periode Aktif'
        : !todayCalendarStatus.isRequired
          ? 'Hari Non-Kerja · Tidak Wajib'
          : null
    : null;

  // Bila logbook hari ini sudah dibuat -> Soft Emerald Hero Bento
  if (todayLog) {
    return (
      <Card
        variant="success"
        radius="hero"
        className="flex h-full flex-col justify-between p-6 sm:p-7"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="glass" className="text-success-ink">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-solid" aria-hidden="true" />
              <span>
                Selesai Dicatat · {todayLog.attachmentCount}/5 Foto
              </span>
            </Badge>
            {calendarContextBadge && (
              <Badge variant="glass" className="text-success-ink">
                {calendarContextBadge}
              </Badge>
            )}
            {streakDays > 0 && (
              <Badge variant="glass" className="text-success-ink tabular-nums">
                <Flame className="h-3.5 w-3.5 text-warning-solid" aria-hidden="true" />
                <span>Streak {streakDays} Hari</span>
              </Badge>
            )}
          </div>

          <h2 className="mt-4 font-display text-xl font-bold leading-snug tracking-tight text-success-ink sm:text-2xl">
            Logbook Hari Ini Sudah Ditulis
          </h2>

          <p className="mt-1 text-xs font-medium text-success-ink/80">
            {formatDateIndonesian(today)}
          </p>

          <p className="mt-3 line-clamp-2 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-success-ink/90">
            {todayLog.description}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            to={`/logs/${todayLog.id}`}
            className={buttonVariants({ variant: 'emerald', size: 'sm' })}
          >
            <span>Buka Logbook</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            to={`/logs/${todayLog.id}/edit`}
            className={buttonVariants({
              variant: 'secondary',
              size: 'sm',
              className: 'bg-card/90 text-primary hover:bg-card',
            })}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ubah Catatan</span>
          </Link>
        </div>
      </Card>
    );
  }

  // Bila logbook hari ini belum dibuat -> Periwinkle / Deep Indigo Dark Hero Bento
  const isTodayOptional = Boolean(
    todayCalendarStatus && !todayCalendarStatus.isRequired,
  );
  const heroHeading = !todayCalendarStatus
    ? 'Belum Mengisi Logbook Hari Ini'
    : statusMeta && !todayCalendarStatus.isRequired
      ? `Hari Ini Berstatus ${statusMeta.label}`
      : !todayCalendarStatus.inPeriod
        ? 'Hari Ini di Luar Periode Magang'
        : !todayCalendarStatus.isRequired
          ? 'Hari Non-Kerja Rutin'
          : 'Belum Mengisi Logbook Hari Ini';

  const heroDescription = !todayCalendarStatus
    ? 'Catat aktivitas dan progres magangmu sebelum pulang agar rekap harian tetap terjaga (≤ 30 detik).'
    : isTodayOptional
      ? `${todayCalendarStatus.note ? `${todayCalendarStatus.note} · ` : ''}Logbook hari ini bersifat opsional dan tidak memutus streak, namun Anda tetap dapat menulis catatan tambahan bila diperlukan.`
      : `${todayCalendarStatus.note ? `${todayCalendarStatus.note} · ` : ''}Catat aktivitas dan progres magangmu sebelum pulang agar rekap harian tetap terjaga (≤ 30 detik).`;

  return (
    <Card
      variant="hero"
      radius="hero"
      className="flex h-full flex-col justify-between p-6 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="glass" dot className="tabular-nums">
              {streakDays > 0
                ? `Streak ${streakDays} Hari · ${driveLabel}`
                : `Hari Ini · ${driveLabel}`}
            </Badge>
            {calendarContextBadge && (
              <Badge variant="glass">{calendarContextBadge}</Badge>
            )}
          </div>

          <h2 className="mt-4 font-display text-xl font-bold leading-snug tracking-tight text-primary sm:text-2xl">
            {heroHeading}
          </h2>

          <p className="mt-1 text-xs font-medium text-primary/75 dark:text-secondary">
            {formatDateIndonesian(today)}
          </p>

          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-primary/85 dark:text-secondary">
            {heroDescription}
          </p>
        </div>

        {/* Dekorasi 4-tile pastel sesuai Komponen 04 FigCraft — lebih redup di Dark Mode agar fokus pada konten utama */}
        <div
          aria-hidden="true"
          className="hidden h-20 w-20 shrink-0 grid-cols-2 gap-1.5 rounded-ds-md border border-border-subtle/40 bg-pill-glass p-2.5 sm:grid dark:opacity-70"
        >
          <span className="rounded-ds-xs border border-bento-amber-border/50 bg-bento-amber" />
          <span className="rounded-full bg-logo-bg border border-logo-border/70" />
          <span className="rounded-ds-xs border border-bento-sky-border/50 bg-bento-sky" />
          <span className="rounded-ds-xs border border-bento-lilac-border/50 bg-bento-lilac" />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          to="/logs/new"
          className={buttonVariants({ variant: 'dark', size: 'md' })}
        >
          <span>Tulis Logbook Sekarang</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
