/**
 * Mengembalikan string tanggal hari ini dalam format YYYY-MM-DD
 * berdasarkan zona waktu lokal perangkat pengguna (BUKAN UTC / toISOString).
 */
export function getTodayLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Melakukan parsing string YYYY-MM-DD menjadi objek Date pada zona waktu lokal
 * (jam 00:00:00 lokal), menghindari bug new Date("YYYY-MM-DD") yang dianggap UTC.
 */
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

/**
 * Memformat string YYYY-MM-DD menjadi format tanggal bahasa Indonesia yang ramah pembaca.
 * Contoh default: "Kamis, 5 November 2026"
 */
export function formatDateIndonesian(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  },
): string {
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat('id-ID', options).format(date);
}

/**
 * Memformat string YYYY-MM-DD menjadi format tanggal ringkas.
 * Contoh: "5 Nov 2026"
 */
export function formatShortDateIndonesian(dateStr: string): string {
  return formatDateIndonesian(dateStr, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}


/**
 * Mengembalikan bulan berjalan dalam format YYYY-MM menurut zona waktu lokal perangkat.
 */
export function getCurrentLocalMonthString(today: string = getTodayLocalDateString()): string {
  return today.slice(0, 7);
}

/**
 * Menggeser bulan YYYY-MM sebanyak `deltaMonths` (boleh negatif) memakai
 * aritmetika indeks bulan, bukan `Date`, sehingga bebas pergeseran zona waktu
 * dan kasus tanggal 31. Contoh: ("2026-01", -1) -> "2025-12".
 */
export function shiftLocalMonthString(month: string, deltaMonths: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const index = year * 12 + (monthNumber - 1) + deltaMonths;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12 + 12) % 12 + 1;
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}`;
}

/**
 * Memformat bulan YYYY-MM menjadi "November 2026" (bahasa Indonesia).
 */
export function formatMonthYearIndonesian(month: string): string {
  return formatDateIndonesian(`${month}-01`, { month: 'long', year: 'numeric' });
}

/**
 * Menghitung hari kerja (Senin–Jumat) dalam `month` (YYYY-MM) yang belum punya logbook,
 * mulai tanggal 1 sampai `today` (inklusif). Bulan lampau dihitung penuh, bulan mendatang kosong.
 * Semua perhitungan memakai tanggal kalender lokal, bukan UTC.
 */
export function getMissingWeekdays(
  month: string,
  loggedDates: readonly string[],
  today: string = getTodayLocalDateString(),
): string[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const logged = new Set(loggedDates);
  const missing: string[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${month}-${String(day).padStart(2, '0')}`;
    if (dateStr > today) break;

    const weekday = parseLocalDate(dateStr).getDay(); // 0 = Minggu, 6 = Sabtu
    const isWeekday = weekday >= 1 && weekday <= 5;
    if (isWeekday && !logged.has(dateStr)) {
      missing.push(dateStr);
    }
  }

  return missing;
}

/**
 * Memvalidasi bahwa string berformat YYYY-MM dan bulan berada pada rentang 01–12.
 */
export function isValidLocalMonthString(monthStr: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) return false;
  const monthNumber = Number(monthStr.slice(5, 7));
  return monthNumber >= 1 && monthNumber <= 12;
}

/**
 * Menghitung jumlah hari kerja (Senin–Jumat) pada `month` (YYYY-MM)
 * mulai tanggal 1 sampai `today` (inklusif).
 */
export function countWeekdaysInMonthUpTo(
  month: string,
  today: string = getTodayLocalDateString(),
): number {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  let count = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${month}-${String(day).padStart(2, '0')}`;
    if (dateStr > today) break;
    const weekday = parseLocalDate(dateStr).getDay();
    if (weekday >= 1 && weekday <= 5) {
      count += 1;
    }
  }

  return count;
}

/**
 * Menghasilkan sel grid kalender bulanan dimulai dari hari Senin (`null` untuk pengisi awal).
 */
export function getMonthCalendarCells(month: string): Array<string | null> {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const firstWeekday = (parseLocalDate(`${month}-01`).getDay() + 6) % 7;

  const leading: Array<string | null> = Array.from(
    { length: firstWeekday },
    () => null,
  );
  const days: string[] = Array.from(
    { length: daysInMonth },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
  );

  return [...leading, ...days];
}

/**
 * Memvalidasi bahwa string berformat YYYY-MM-DD dan merupakan tanggal kalender lokal nyata
 * (menolak tanggal tidak valid seperti 2026-02-31 atau bulan 13).
 */
export function isValidLocalDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

/**
 * Menggeser tanggal YYYY-MM-DD sebanyak `offsetDays` hari pada kalender lokal perangkat.
 */
export function shiftLocalDateString(dateStr: string, offsetDays: number): string {
  const base = parseLocalDate(dateStr);
  base.setDate(base.getDate() + offsetDays);
  const year = base.getFullYear();
  const month = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Mengembalikan 7 tanggal (Senin s.d. Minggu) dalam minggu lokal yang memuat `today`.
 */
export function getCurrentWeekDates(today: string = getTodayLocalDateString()): string[] {
  const date = parseLocalDate(today);
  const dayOfWeek = date.getDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = shiftLocalDateString(today, offsetToMonday);

  return Array.from({ length: 7 }, (_, index) => shiftLocalDateString(monday, index));
}

/**
 * Menghitung streak hari magang berurutan mundur dari `today`.
 * - Jika `today` belum diisi, perhitungan mulai dari kemarin agar streak belum patah sebelum pulang.
 * - Akhir pekan (Sabtu/Minggu) tanpa logbook dilewati agar streak hari kerja (Sen–Jum) tetap terjaga;
 *   jika pengguna tetap mengisi di akhir pekan, hari tersebut tetap dihitung.
 */
export function calculateLogStreak(
  loggedDates: readonly string[],
  today: string = getTodayLocalDateString(),
): number {
  if (loggedDates.length === 0) return 0;

  const logged = new Set(loggedDates);
  let cursor = logged.has(today) ? today : shiftLocalDateString(today, -1);
  let streak = 0;

  // Batas aman 366 iterasi untuk mencegah loop tak terbatas
  for (let i = 0; i < 366; i++) {
    if (logged.has(cursor)) {
      streak += 1;
      cursor = shiftLocalDateString(cursor, -1);
      continue;
    }

    const weekday = parseLocalDate(cursor).getDay();
    const isWeekend = weekday === 0 || weekday === 6;
    if (isWeekend) {
      cursor = shiftLocalDateString(cursor, -1);
      continue;
    }

    break;
  }

  return streak;
}
