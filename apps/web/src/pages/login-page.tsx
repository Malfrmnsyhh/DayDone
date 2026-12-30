import { ShieldCheck } from 'lucide-react';
import { GoogleLoginButton } from '../auth/google-login-button.js';
import { Badge } from '../components/ui/badge.js';
import { Card } from '../components/ui/card.js';

const VALUE_CARDS = [
  {
    variant: 'amber' as const,
    chip: 'Konsisten',
    title: '1 Hari 1 Logbook',
    description: 'Terurut otomatis dengan pelacak hari kerja kosong.',
  },
  {
    variant: 'sky' as const,
    chip: 'Google Drive',
    title: 'Milikmu Sepenuhnya',
    description: 'Hingga 5 foto/hari, resize 2048px, EXIF GPS dihapus.',
  },
  {
    variant: 'lilac' as const,
    chip: 'Rekap Cepat',
    title: 'Salin & Audit Mudah',
    description: 'Filter bulan, cari kata kunci, & salin ke laporan.',
  },
];

export function LoginPage() {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas text-primary lg:grid-cols-12">
      {/* Panel Kiri: Showcase Visual Soft Pastel Bento (Periwinkle Hero / Deep Indigo Dark) */}
      <section
        aria-label="Tentang DayDone"
        className="flex flex-col justify-between gap-10 border-b border-hero-border bg-hero-bg px-6 py-8 text-primary sm:px-10 sm:py-10 lg:col-span-6 lg:border-b-0 lg:border-r lg:px-12 lg:py-12"
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ds-md border border-logo-border bg-logo-bg font-display text-base font-bold tracking-tight text-logo-ink shadow-xs">
            DD
          </div>
          <div>
            <p className="font-display text-lg font-bold leading-tight tracking-tight text-primary">
              DayDone
            </p>
            <p className="text-xs font-medium leading-tight text-primary/80">
              Logbook Harian Mahasiswa Magang
            </p>
          </div>
        </div>

        {/* Hero Value Proposition */}
        <div className="max-w-xl space-y-4">
          <Badge variant="glass" className="px-3.5 py-1.5 text-xs">
            Web Dashboard &amp; Mobile App Terintegrasi
          </Badge>

          <h1 className="font-display text-3xl font-bold leading-[1.15] tracking-tight text-primary sm:text-4xl lg:text-[40px]">
            Catat logbook magang ≤ 30 detik, foto otomatis tersimpan di Google Drive.
          </h1>

          <p className="text-sm leading-relaxed text-primary/85 sm:text-base">
            Tulis kegiatan harian dari HP di tempat magang, lalu tinjau, cari, dan rapikan
            rekap bulanan dari dashboard web dalam satu klik.
          </p>
        </div>

        {/* 3 Mini Bento Pastel Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {VALUE_CARDS.map((item) => (
            <Card
              key={item.title}
              variant={item.variant}
              radius="bento"
              className="flex flex-col justify-between p-4"
            >
              <div>
                <Badge variant="glass" className="px-2.5 py-0.5 text-[11px]">
                  {item.chip}
                </Badge>
                <p className="mt-3 font-display text-sm font-bold leading-snug">
                  {item.title}
                </p>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed opacity-90">
                {item.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Panel Kanan: Kartu Autentikasi Google OAuth */}
      <main className="flex flex-col items-center justify-center bg-canvas px-4 py-10 sm:px-8 lg:col-span-6 lg:px-12">
        <Card
          variant="white"
          radius="hero"
          className="w-full max-w-[440px] p-7 shadow-sm sm:p-9"
        >
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-primary">
                Masuk ke DayDone
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Gunakan akun Google kampus atau pribadi Anda untuk mulai mencatat logbook
                tanpa perlu membuat password baru.
              </p>
            </div>

            <GoogleLoginButton />

            {/* Callout Transparansi Privasi Emerald */}
            <div className="rounded-ds-md border border-success-border bg-success-bg p-4 text-xs text-success-ink">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-success-solid"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold leading-snug">
                    Transparansi Izin Google Drive (<code>drive.file</code>)
                  </p>
                  <p className="leading-relaxed opacity-90">
                    DayDone hanya membuat dan mengakses folder <code>DayDone</code> miliknya
                    sendiri. File lain di Drive pribadi Anda tidak pernah bisa dilihat atau
                    diubah.
                  </p>
                </div>
              </div>
            </div>

            <p className="border-t border-border-subtle pt-4 text-center text-[11px] leading-relaxed text-muted">
              Sesi aman (HttpOnly Cookie · 30 hari) · Tetap bisa mencatat teks meski izin
              Drive ditolak.
            </p>
          </div>
        </Card>

        <footer className="mt-6 text-center text-xs text-muted">
          DayDone &copy; {new Date().getFullYear()} &mdash; Logbook Magang Privat &amp; Aman
        </footer>
      </main>
    </div>
  );
}
