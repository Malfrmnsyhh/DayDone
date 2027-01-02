import {
  ArrowRight,
  CalendarX2,
  CheckCircle2,
  Flame,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  resolveActiveCalendarOverview,
  useCalendarDayStatuses,
  useCalendarOverview,
} from '../api/calendar.js';
import { useLogByDate, useLogsList, useLogStats } from '../api/logs.js';
import { useAuth } from '../auth/auth-context.js';
import { ErrorState } from '../components/common/error-state.js';
import { ListSkeleton } from '../components/common/loading-skeleton.js';
import { EmptyState } from '../components/dashboard/empty-state.js';
import { LogCard } from '../components/dashboard/log-card.js';
import { TodayCard } from '../components/dashboard/today-card.js';
import { TodayScheduleCard } from '../components/dashboard/today-schedule-card.js';
import { WeeklyDateStrip } from '../components/dashboard/weekly-date-strip.js';
import { DriveBanner } from '../components/drive/drive-banner.js';
import { Badge } from '../components/ui/badge.js';
import { Button, buttonVariants } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import {
  calculateLogStreak,
  countWeekdaysInMonthUpTo,
  formatDateIndonesian,
  formatMonthYearIndonesian,
  getCurrentLocalMonthString,
  getCurrentWeekDates,
  getMissingWeekdays,
  getTodayLocalDateString,
} from '../lib/date.js';

const RECENT_LOGS_LIMIT = 5;

export function DashboardPage() {
  const { user } = useAuth();
  const { hash, search } = useLocation();
  const navigate = useNavigate();

  const isLegacyLogsHash = hash === '#daftar-logbook';
  const isLegacyRecapHash = hash === '#rekap';
  const isLegacyRedirect = isLegacyLogsHash || isLegacyRecapHash;

  const today = getTodayLocalDateString();
  const currentMonth = getCurrentLocalMonthString(today);
  const weekDates = useMemo(() => getCurrentWeekDates(today), [today]);
  const weekStartMonth = weekDates[0]?.slice(0, 7) ?? currentMonth;
  const spansPrevMonth = weekStartMonth !== currentMonth;

  const {
    data: currentMonthStats,
    isLoading: isCurrentStatsLoading,
    isError: isStatsError,
    refetch: refetchStats,
  } = useLogStats(currentMonth, { enabled: !isLegacyRedirect });

  const { data: prevMonthStats, isLoading: isPrevStatsLoading } = useLogStats(
    weekStartMonth,
    { enabled: !isLegacyRedirect && spansPrevMonth },
  );

  const { data: rawCalendarOverview } = useCalendarOverview(
    currentMonth,
    today,
    { enabled: !isLegacyRedirect },
  );
  const activeOverview = resolveActiveCalendarOverview(rawCalendarOverview);

  const weekStartDate = weekDates[0] ?? today;
  const weekEndDate = weekDates[weekDates.length - 1] ?? today;
  const { data: crossMonthWeekStatuses } = useCalendarDayStatuses(
    weekStartDate,
    weekEndDate,
    {
      enabled: !isLegacyRedirect && Boolean(activeOverview) && spansPrevMonth,
    },
  );

  const combinedLoggedDates = useMemo(() => {
    const currentDates = currentMonthStats?.loggedDates ?? [];
    const prevDates = spansPrevMonth ? (prevMonthStats?.loggedDates ?? []) : [];
    if (prevDates.length === 0) return currentDates;
    return Array.from(new Set([...prevDates, ...currentDates]));
  }, [
    currentMonthStats?.loggedDates,
    prevMonthStats?.loggedDates,
    spansPrevMonth,
  ]);

  const streakDays = useMemo(() => {
    if (activeOverview && typeof activeOverview.streakDays === 'number') {
      return activeOverview.streakDays;
    }
    return calculateLogStreak(combinedLoggedDates, today);
  }, [activeOverview, combinedLoggedDates, today]);

  const missingDays = useMemo(() => {
    if (activeOverview?.monthSummary) {
      return activeOverview.monthSummary.missingDates;
    }
    return currentMonthStats
      ? getMissingWeekdays(currentMonth, currentMonthStats.loggedDates, today)
      : [];
  }, [activeOverview, currentMonthStats, currentMonth, today]);

  const weekdaysElapsed = useMemo(() => {
    if (activeOverview?.monthSummary) {
      return activeOverview.monthSummary.requiredDaysElapsed;
    }
    return countWeekdaysInMonthUpTo(currentMonth, today);
  }, [activeOverview, currentMonth, today]);

  // Berbagi cache TanStack Query ['logs', 'by-date', today] dengan TodayCard
  // agar header hanya menampilkan aksi sekunder saat logbook hari ini sudah ditulis.
  const { data: todayLog } = useLogByDate(today, {
    enabled: !isLegacyRedirect,
  });

  const {
    data: recentLogsData,
    isLoading: isLogsLoading,
    isError: isLogsError,
    refetch: refetchLogs,
  } = useLogsList(
    { page: 1, limit: RECENT_LOGS_LIMIT },
    { enabled: !isLegacyRedirect },
  );

  const handleSelectLoggedDate = useCallback(
    (date: string) => {
      navigate(`/logs?from=${date}&to=${date}&page=1`);
    },
    [navigate],
  );

  // Alihkan bookmark lama `/#daftar-logbook` dan `/#rekap` ke halaman khusus yang setara
  if (isLegacyLogsHash) {
    return <Navigate to={`/logs${search}`} replace />;
  }
  if (isLegacyRecapHash) {
    return <Navigate to={`/recap${search}`} replace />;
  }

  const recentLogs = (recentLogsData?.data ?? []).slice(0, RECENT_LOGS_LIMIT);
  const totalAllLogs =
    recentLogsData?.meta?.total ?? currentMonthStats?.totalAllTime;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Teman Magang';
  const monthLabel = formatMonthYearIndonesian(currentMonth);
  const filledWeekdays = activeOverview?.monthSummary
    ? activeOverview.monthSummary.requiredDaysFilled
    : Math.max(0, weekdaysElapsed - missingDays.length);
  const progressPercent = activeOverview?.monthSummary
    ? activeOverview.monthSummary.completionRate
    : weekdaysElapsed > 0
      ? Math.min(100, Math.round((filledWeekdays / weekdaysElapsed) * 100))
      : 100;

  return (
    <div className="space-y-6">
      {/* Top Bar Personal — saat hari ini kosong, CTA utama tunggal berada di Hero TodayCard */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            Halo, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {formatDateIndonesian(today)}
          </p>
        </div>

        {todayLog && (
          <Link
            to="/logs/new"
            className={buttonVariants({
              variant: 'secondary',
              size: 'sm',
              className: 'self-start sm:self-auto',
            })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Catat Tanggal Lain</span>
          </Link>
        )}
      </header>

      {/* Banner Notifikasi Google Drive */}
      <DriveBanner />

      {/* Row 1: Hero Bento Hari Ini + Weekly Date Pill Strip */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <TodayCard
            streakDays={streakDays}
            todayCalendarStatus={activeOverview?.todayStatus ?? null}
          />
        </div>
        <div className="xl:col-span-5">
          <WeeklyDateStrip
            loggedDates={combinedLoggedDates}
            today={today}
            isLoading={
              isCurrentStatsLoading || (spansPrevMonth && isPrevStatsLoading)
            }
            onSelectLoggedDate={handleSelectLoggedDate}
            calendarOverview={activeOverview}
            weekDayStatuses={
              spansPrevMonth ? crossMonthWeekStatuses : activeOverview?.dayStatuses
            }
          />
        </div>
      </div>

      {/* Row 1.5: Jadwal Hari Ini Ringkas (maks. 3 agenda) */}
      <TodayScheduleCard today={today} enabled={!isLegacyRedirect} />

      {/* Row 2: Progress Ringkas Bulan Ini + Ringkasan Hari Kosong Kompak */}
      <section aria-labelledby="home-progress-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="home-progress-heading"
            className="font-display text-base font-bold text-primary"
          >
            Progress {monthLabel}
          </h2>
          <Link
            to="/recap"
            className="inline-flex items-center gap-1 rounded-pill text-xs font-semibold text-accent transition hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>Buka Rekap &amp; Ekspor</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isCurrentStatsLoading && (
          <div
            role="status"
            aria-live="polite"
            aria-label="Memuat ringkasan progress bulanan"
            className="grid animate-pulse grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <span className="sr-only">Memuat ringkasan progress bulanan...</span>
            <div
              aria-hidden="true"
              className="h-28 rounded-bento border border-border-subtle bg-surface-subtle lg:col-span-7"
            />
            <div
              aria-hidden="true"
              className="h-28 rounded-bento border border-border-subtle bg-surface-subtle lg:col-span-5"
            />
          </div>
        )}

        {isStatsError && (
          <Card
            role="alert"
            variant="danger"
            radius="bento"
            className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
          >
            <span className="font-medium text-danger-ink">
              Gagal memuat ringkasan progress bulan ini.
            </span>
            <Button variant="danger" size="sm" onClick={() => refetchStats()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Muat Ulang</span>
            </Button>
          </Card>
        )}

        {currentMonthStats && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Kartu Progress Ringkas */}
            <Card
              variant="white"
              radius="bento"
              className="flex flex-col justify-between gap-3.5 p-5 lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-muted">
                    {activeOverview?.activePeriod
                      ? `Kehadiran hari wajib ${monthLabel} · ${activeOverview.activePeriod.name}`
                      : `Kehadiran hari kerja ${monthLabel}`}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">
                    {currentMonthStats.totalThisMonth} logbook{' '}
                    <span className="text-sm font-medium text-muted">
                      · {currentMonthStats.totalAllTime} total
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {streakDays > 0 && (
                    <Badge variant="periwinkle" className="tabular-nums">
                      <Flame className="h-3.5 w-3.5 text-warning-solid" aria-hidden="true" />
                      <span>Streak {streakDays} hari</span>
                    </Badge>
                  )}
                  <Badge variant="neutral" className="tabular-nums">
                    {filledWeekdays}/{weekdaysElapsed}{' '}
                    {activeOverview ? 'hari wajib' : 'hari kerja'}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <progress
                  value={progressPercent}
                  max={100}
                  data-status={progressPercent === 100 ? 'completed' : undefined}
                  aria-label={`Progress kehadiran ${activeOverview ? 'hari wajib' : 'hari kerja'} ${monthLabel}`}
                  className="dd-progress h-2.5 w-full"
                />
                <span className="shrink-0 text-xs font-bold text-primary tabular-nums">
                  {progressPercent}%
                </span>
              </div>

              {activeOverview?.periodProgress && (
                <p className="text-[11px] font-medium text-muted tabular-nums">
                  Progress periode: {activeOverview.periodProgress.requiredDaysFilled}/
                  {activeOverview.periodProgress.totalRequiredDays} hari wajib terisi ·
                  Sisa {activeOverview.periodProgress.remainingRequiredDays} hari wajib (
                  {activeOverview.periodProgress.remainingCalendarDays} hari kalender)
                </p>
              )}
            </Card>

            {/* Ringkasan Hari Kosong Kompak -> tautan ke /recap */}
            {missingDays.length > 0 ? (
              <Card
                variant="warning"
                radius="bento"
                className="flex flex-col justify-between gap-3 p-5 lg:col-span-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-sm border border-warning-border bg-pill-glass text-warning-ink"
                  >
                    <CalendarX2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-warning-ink tabular-nums">
                      {missingDays.length} hari belum diisi
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-warning-ink/90">
                      Lengkapi hari kerja yang terlewat di halaman Rekap agar catatan
                      bulanan tetap utuh.
                    </p>
                  </div>
                </div>

                <Link
                  to="/recap"
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 self-start rounded-pill border border-warning-border bg-pill-glass px-4 py-1.5 text-xs font-semibold text-warning-ink transition hover:border-warning-solid focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span>Lihat di Rekap</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>
            ) : (
              <Card
                variant="success"
                radius="bento"
                className="flex flex-col justify-between gap-3 p-5 lg:col-span-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-sm border border-success-border bg-pill-glass text-success-ink"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold text-success-ink">
                      {activeOverview
                        ? 'Tidak ada hari wajib kosong'
                        : 'Tidak ada hari kerja kosong'}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-success-ink/90">
                      {activeOverview
                        ? `Semua hari wajib ${monthLabel} sudah tercatat sampai hari ini.`
                        : `Semua hari kerja ${monthLabel} sudah tercatat sampai hari ini.`}
                    </p>
                  </div>
                </div>

                <Link
                  to="/recap"
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 self-start rounded-pill border border-success-border bg-pill-glass px-4 py-1.5 text-xs font-semibold text-success-ink transition hover:border-success-solid focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span>Buka Rekap Bulanan</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>
            )}
          </div>
        )}
      </section>

      {/* Row 3: Maksimal 5 Logbook Terbaru + tautan "Lihat semua" ke /logs */}
      <section aria-labelledby="recent-logs-heading" className="space-y-4 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="recent-logs-heading"
              className="flex flex-wrap items-center gap-2.5 font-display text-xl font-bold tracking-tight text-primary"
            >
              <span>Logbook Terbaru</span>
              {typeof totalAllLogs === 'number' && (
                <Badge variant="periwinkle" className="tabular-nums">
                  {totalAllLogs} Catatan
                </Badge>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Menampilkan hingga {RECENT_LOGS_LIMIT} catatan terakhir Anda.
            </p>
          </div>

          <Link
            to="/logs"
            className={buttonVariants({
              variant: 'secondary',
              size: 'sm',
            })}
          >
            <span>Lihat semua</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLogsLoading && (
          <ListSkeleton count={3} label="Memuat logbook terbaru..." />
        )}

        {isLogsError && (
          <ErrorState
            title="Gagal Memuat Logbook"
            message="Tidak dapat mengambil daftar logbook terbaru dari server. Pastikan API backend aktif."
            onRetry={() => refetchLogs()}
          />
        )}

        {!isLogsLoading && !isLogsError && recentLogs.length === 0 && (
          <EmptyState isFiltered={false} />
        )}

        {!isLogsLoading && !isLogsError && recentLogs.length > 0 && (
          <div className="space-y-3">
            {recentLogs.map((log, index) => (
              <LogCard key={log.id} log={log} accentIndex={index} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
