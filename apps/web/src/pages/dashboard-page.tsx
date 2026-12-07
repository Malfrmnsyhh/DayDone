import { Plus } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLogsList, useLogStats } from '../api/logs.js';
import { useAuth } from '../auth/auth-context.js';
import { ErrorState } from '../components/common/error-state.js';
import { ListSkeleton } from '../components/common/loading-skeleton.js';
import { EmptyState } from '../components/dashboard/empty-state.js';
import { LogCard } from '../components/dashboard/log-card.js';
import { LogFilterBar } from '../components/dashboard/log-filter-bar.js';
import { MonthStatsCard } from '../components/dashboard/month-stats-card.js';
import { MonthlyExportCard } from '../components/dashboard/monthly-export-card.js';
import { Pagination } from '../components/dashboard/pagination.js';
import { TodayCard } from '../components/dashboard/today-card.js';
import { WeeklyDateStrip } from '../components/dashboard/weekly-date-strip.js';
import { DriveBanner } from '../components/drive/drive-banner.js';
import { Badge } from '../components/ui/badge.js';
import { buttonVariants } from '../components/ui/button.js';
import {
  calculateLogStreak,
  formatDateIndonesian,
  getCurrentLocalMonthString,
  getCurrentWeekDates,
  getTodayLocalDateString,
} from '../lib/date.js';

export function DashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const search = searchParams.get('search') || undefined;
  const from = searchParams.get('from') || undefined;
  const to = searchParams.get('to') || undefined;
  const tagId = searchParams.get('tagId') || undefined;

  const today = getTodayLocalDateString();
  const currentMonth = getCurrentLocalMonthString(today);
  const weekDates = useMemo(() => getCurrentWeekDates(today), [today]);
  const weekStartMonth = weekDates[0]?.slice(0, 7) ?? currentMonth;
  const spansPrevMonth = weekStartMonth !== currentMonth;

  // Berbagi cache TanStack Query ['logs', 'stats', currentMonth] dengan MonthStatsCard
  const { data: currentMonthStats, isLoading: isCurrentStatsLoading } =
    useLogStats(currentMonth);
  const { data: prevMonthStats, isLoading: isPrevStatsLoading } = useLogStats(
    weekStartMonth,
    { enabled: spansPrevMonth },
  );

  const combinedLoggedDates = useMemo(() => {
    const currentDates = currentMonthStats?.loggedDates ?? [];
    const prevDates = spansPrevMonth ? (prevMonthStats?.loggedDates ?? []) : [];
    if (prevDates.length === 0) return currentDates;
    return Array.from(new Set([...prevDates, ...currentDates]));
  }, [currentMonthStats?.loggedDates, prevMonthStats?.loggedDates, spansPrevMonth]);

  const streakDays = useMemo(
    () => calculateLogStreak(combinedLoggedDates, today),
    [combinedLoggedDates, today],
  );

  const { data, isLoading, isError, refetch } = useLogsList({
    page,
    limit: 10,
    search,
    from,
    to,
    tagId,
  });

  const handlePageChange = useCallback(
    (newPage: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('page', String(newPage));
        return next;
      });
      const listSection = document.getElementById('daftar-logbook');
      if (listSection && typeof listSection.scrollIntoView === 'function') {
        listSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [setSearchParams],
  );

  const handleResetFilter = useCallback(() => {
    setSearchParams(new URLSearchParams({ page: '1' }));
  }, [setSearchParams]);

  const handleSelectLoggedDate = useCallback(
    (date: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('from', date);
        next.set('to', date);
        next.set('page', '1');
        return next;
      });
      const listSection = document.getElementById('daftar-logbook');
      if (listSection && typeof listSection.scrollIntoView === 'function') {
        listSection.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [setSearchParams],
  );

  const hasFilters = Boolean(search || from || to || tagId);
  const logs = data?.data || [];
  const meta = data?.meta;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Teman Magang';

  return (
    <div className="space-y-6">
      {/* Top Bar Personal (Sesuai Frame 02 & 03 FigCraft) */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            Halo, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {formatDateIndonesian(today)}
          </p>
        </div>

        <Link
          to="/logs/new"
          className={buttonVariants({
            variant: 'dark',
            size: 'md',
            className: 'self-start sm:self-auto',
          })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Catat Logbook</span>
        </Link>
      </header>

      {/* Banner Notifikasi Google Drive */}
      <DriveBanner />

      {/* Row 1: Hero Bento Hari Ini + Weekly Date Pill Strip */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <TodayCard streakDays={streakDays} />
        </div>
        <div className="xl:col-span-5">
          <WeeklyDateStrip
            loggedDates={combinedLoggedDates}
            today={today}
            isLoading={isCurrentStatsLoading || (spansPrevMonth && isPrevStatsLoading)}
            onSelectLoggedDate={handleSelectLoggedDate}
          />
        </div>
      </div>

      {/* Row 2: 3 Kartu Pastel Bento Ringkasan Bulanan (FR-13) */}
      <MonthStatsCard />

      {/* Ekspor Rekap Bulanan PDF/DOCX (Fase E2) */}
      <MonthlyExportCard />

      {/* Row 3: Daftar Logbook & Filter (target anchor #daftar-logbook dari Sidebar) */}
      <section
        id="daftar-logbook"
        aria-labelledby="logs-list-heading"
        className="scroll-mt-20 space-y-4 pt-2"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="logs-list-heading"
              className="flex flex-wrap items-center gap-2.5 font-display text-xl font-bold tracking-tight text-primary"
            >
              <span>Daftar Logbook</span>
              {meta && typeof meta.total === 'number' && (
                <Badge variant="periwinkle" className="tabular-nums">
                  {meta.total} Catatan
                </Badge>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Riwayat seluruh catatan aktivitas dan tugas magang Anda.
            </p>
          </div>

          <Link
            to="/logs/new"
            className={buttonVariants({
              variant: 'secondary',
              size: 'sm',
              className: 'self-start sm:self-auto',
            })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tulis Logbook</span>
          </Link>
        </div>

        {/* Filter & Pencarian */}
        <LogFilterBar />

        {/* Area Konten Daftar */}
        {isLoading && <ListSkeleton count={4} />}

        {isError && (
          <ErrorState
            title="Gagal Memuat Logbook"
            message="Tidak dapat mengambil daftar logbook dari server. Pastikan API backend aktif."
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && logs.length === 0 && (
          <EmptyState
            isFiltered={hasFilters}
            onResetFilter={handleResetFilter}
          />
        )}

        {!isLoading && !isError && logs.length > 0 && (
          <div className="space-y-4">
            <div className="space-y-3">
              {logs.map((log, index) => (
                <LogCard key={log.id} log={log} accentIndex={index} />
              ))}
            </div>

            {meta && (
              <Pagination
                currentPage={meta.page}
                totalPages={meta.totalPages}
                totalItems={meta.total}
                onPageChange={handlePageChange}
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
