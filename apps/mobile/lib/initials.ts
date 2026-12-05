/**
 * Mengambil maksimal 2 inisial dari nama pengguna untuk avatar.
 * Mengembalikan "?" bila nama tidak tersedia.
 */
export function getInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return '?';

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Mengambil nama panggilan (kata pertama) dengan fallback yang ramah. */
export function getFirstName(
  name?: string | null,
  fallback = 'Mahasiswa',
): string {
  return (name ?? '').trim().split(/\s+/)[0] || fallback;
}
