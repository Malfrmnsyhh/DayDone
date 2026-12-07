import { ACTIVITIES, SUBJECTS } from './dummy-logs.data.js';

export { STARTER_TAGS, type StarterTag } from './dummy-logs.data.js';

/**
 * Helper murni (tanpa I/O) untuk seed-dummy-logs.ts agar mudah diuji.
 * Tidak mengimpor Prisma maupun dotenv.
 */

export const DEFAULT_SEED_MONTHS = ['2026-09', '2026-10', '2026-11'] as const;

export interface SeedArgs {
  email: string;
  months: string[];
  dryRun: boolean;
}

export class SeedArgsError extends Error {}

const MONTH_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])$/;

/** Mem-parse argumen CLI: --email=<email> (wajib), --months=a,b (opsional), --dry-run. */
export function parseSeedArgs(argv: readonly string[]): SeedArgs {
  let email = '';
  let months: string[] = [...DEFAULT_SEED_MONTHS];
  let dryRun = false;

  for (const arg of argv) {
    if (arg === '--') continue;
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--email=')) {
      email = arg.slice('--email='.length).trim();
    } else if (arg.startsWith('--months=')) {
      months = arg
        .slice('--months='.length)
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
    } else {
      throw new SeedArgsError(`Argumen tidak dikenal: ${arg}`);
    }
  }

  if (!email) {
    throw new SeedArgsError(
      'Argumen --email=<email> wajib diisi (akun yang sudah ada di database).',
    );
  }
  if (months.length === 0) {
    throw new SeedArgsError('Argumen --months tidak boleh kosong.');
  }
  const invalid = months.find((m) => !MONTH_PATTERN.test(m));
  if (invalid) {
    throw new SeedArgsError(
      `Format bulan tidak valid: "${invalid}" (gunakan YYYY-MM, contoh 2026-11).`,
    );
  }

  return { email, months: [...new Set(months)], dryRun };
}

/** Semua hari kerja (Senin–Jumat) dalam bulan YYYY-MM sebagai YYYY-MM-DD, urut naik. */
export function getWeekdaysInMonth(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const result: string[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const weekday = new Date(Date.UTC(year, monthNumber - 1, day)).getUTCDay();
    if (weekday >= 1 && weekday <= 5) {
      result.push(`${month}-${String(day).padStart(2, '0')}`);
    }
  }
  return result;
}

/** PRNG deterministik (mulberry32) dari seed string agar hasil seeder reproducible. */
export function createRng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deskripsi kegiatan 2–3 kalimat berbeda, deterministik per tanggal. */
export function generateDescription(date: string): string {
  const rng = createRng(`desc:${date}`);
  const count = rng() < 0.5 ? 2 : 3;
  const used = new Set<number>();
  const parts: string[] = [];

  while (parts.length < count) {
    const index = Math.floor(rng() * ACTIVITIES.length);
    if (used.has(index)) continue;
    used.add(index);
    const subject = SUBJECTS[Math.floor(rng() * SUBJECTS.length)];
    parts.push(ACTIVITIES[index](subject));
  }
  return parts.join(' ');
}

/** Waktu pembuatan realistis 09:00–17:30 WIB (UTC+7) untuk tanggal lokal tertentu. */
export function generateCreatedAt(date: string): Date {
  const rng = createRng(`time:${date}`);
  const start = 9 * 60;
  const end = 17 * 60 + 30;
  const minutes = start + Math.floor(rng() * (end - start + 1));
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return new Date(`${date}T${hh}:${mm}:00.000+07:00`);
}

export interface DummyEntry {
  date: string;
  description: string;
  createdAt: Date;
}

/**
 * Entri dummy untuk hari kerja yang masih kosong. Tanggal yang sudah punya
 * logbook (`existingDates`) dan tanggal yang belum terjadi (> `today`) dilewati,
 * sehingga logbook yang ada tidak pernah ditimpa.
 */
export function buildDummyEntries(
  months: readonly string[],
  existingDates: ReadonlySet<string>,
  today: string,
): { entries: DummyEntry[]; skippedExisting: number; skippedFuture: number } {
  const entries: DummyEntry[] = [];
  let skippedExisting = 0;
  let skippedFuture = 0;

  for (const month of months) {
    for (const date of getWeekdaysInMonth(month)) {
      if (date > today) {
        skippedFuture++;
      } else if (existingDates.has(date)) {
        skippedExisting++;
      } else {
        entries.push({
          date,
          description: generateDescription(date),
          createdAt: generateCreatedAt(date),
        });
      }
    }
  }
  return { entries, skippedExisting, skippedFuture };
}
