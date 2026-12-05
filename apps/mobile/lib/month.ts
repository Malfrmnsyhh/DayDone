/**
 * Menggeser string bulan YYYY-MM sebanyak `deltaMonths` bulan.
 * Perhitungan memakai aritmetika indeks bulan, bukan objek Date, supaya
 * tidak ada risiko pergeseran zona waktu maupun bug tanggal 31.
 */
export function shiftLocalMonthString(
  monthStr: string,
  deltaMonths: number,
): string {
  const [year, month] = monthStr.split('-').map(Number);
  const zeroBased = (year ?? 1970) * 12 + (month ?? 1) - 1 + deltaMonths;

  const shiftedYear = Math.floor(zeroBased / 12);
  const shiftedMonth = (zeroBased % 12) + 1;

  return `${String(shiftedYear).padStart(4, '0')}-${String(shiftedMonth).padStart(2, '0')}`;
}

/** Memvalidasi format YYYY-MM dengan bulan 01–12. */
export function isValidMonthString(monthStr: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) return false;

  const month = Number(monthStr.slice(5, 7));
  return month >= 1 && month <= 12;
}
