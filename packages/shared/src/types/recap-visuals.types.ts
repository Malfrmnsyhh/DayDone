import type { LogTagDistributionItem } from './log.types.js';

export type RecapConsistencyMode = 'CALENDAR' | 'FALLBACK_MON_FRI';

export interface RecapConsistencyDonutData {
  month: string;
  mode: RecapConsistencyMode;
  hasElapsedRequiredDays: boolean;
  requiredDaysElapsed: number;
  filledDays: number;
  missingDays: number;
  /** Persentase konsistensi (0–100), atau `null` bila belum ada hari wajib berjalan. */
  percentage: number | null;
  /** Jumlah logbook bulan ini yang dibuat pada hari tidak wajib (tidak memengaruhi donut). */
  optionalLoggedDays: number;
}

export type RecapWeeklyBucketState = 'ACTIVE' | 'UPCOMING' | 'NO_REQUIRED_DAYS';

export interface RecapWeeklyConsistencyBucket {
  weekNumber: number;
  label: string;
  /** Tanggal awal irisan minggu di dalam bulan terpilih (YYYY-MM-DD). */
  startDate: string;
  /** Tanggal akhir irisan minggu di dalam bulan terpilih (YYYY-MM-DD). */
  endDate: string;
  /** Jumlah hari wajib yang sudah berjalan sampai `today` pada irisan minggu ini. */
  requiredDaysElapsed: number;
  /** Jumlah hari wajib berjalan yang memiliki logbook pada irisan minggu ini. */
  filledDays: number;
  missingDays: number;
  /** Persentase konsistensi minggu (0–100), atau `null` saat `UPCOMING` / `NO_REQUIRED_DAYS`. */
  percentage: number | null;
  state: RecapWeeklyBucketState;
}

export interface RecapTagOtherBucket {
  label: string;
  tagCount: number;
  /** Total pemakaian tag gabungan di luar 6 tag teratas. */
  logCount: number;
}

export interface RecapTagDistributionSummary {
  entries: LogTagDistributionItem[];
  otherEntry: RecapTagOtherBucket | null;
  maxCount: number;
  taggedLogCount: number;
  untaggedLogCount: number;
  hasTaggedLogs: boolean;
}

export type RecapStatusCompositionKey =
  | 'ROUTINE_WORKDAY'
  | 'WFH'
  | 'EXTRA_WORKDAY'
  | 'EXEMPT'
  | 'ROUTINE_NON_WORKDAY';

export interface RecapStatusCompositionSegment {
  key: RecapStatusCompositionKey;
  label: string;
  count: number;
  percentage: number;
}

export interface RecapStatusCompositionData {
  month: string;
  periodName: string;
  intersectionStart: string | null;
  intersectionEnd: string | null;
  /** Total hari terjadwal dalam irisan bulan terpilih dan periode aktif (sama dengan jumlah seluruh segmen). */
  totalDaysInIntersection: number;
  segments: RecapStatusCompositionSegment[];
}
