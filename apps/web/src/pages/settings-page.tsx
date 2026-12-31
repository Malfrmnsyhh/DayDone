import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HardDrive,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDeleteUser } from '../api/users.js';
import { useAuth } from '../auth/auth-context.js';
import { InternshipCalendarSection } from '../components/calendar/internship-calendar-section.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { UserAvatar } from '../components/user-avatar.js';
import { cn } from '../lib/cn.js';
import { useTheme, type ThemeMode } from '../theme/theme-context.js';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemeMode;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Sistem', icon: Monitor },
];

export function SettingsPage() {
  const { user, logout, loginWithCode, refreshUser } = useAuth();
  const { theme, systemTheme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const deleteUserMutation = useDeleteUser();

  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [driveFeedback, setDriveFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Modal hapus akun state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteTitleId = useId();
  const deleteDescId = useId();
  const isMountedRef = useRef(true);
  const isDeletingRef = useRef(false);
  const isConnectingRef = useRef(false);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const confirmInputRef = useRef<HTMLInputElement>(null);
  const openDeleteTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Fokus awal & pengembalian fokus modal Danger Zone
  useEffect(() => {
    if (!isDeleteModalOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    confirmInputRef.current?.focus();

    return () => {
      document.body.style.overflow = originalOverflow;
      openDeleteTriggerRef.current?.focus();
    };
  }, [isDeleteModalOpen]);

  // Global Escape + focus trap Tab / Shift+Tab untuk modal Danger Zone
  useEffect(() => {
    if (!isDeleteModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteUserMutation.isPending) {
        e.preventDefault();
        setIsDeleteModalOpen(false);
        return;
      }

      if (e.key === 'Tab' && deleteDialogRef.current) {
        const focusables = Array.from(
          deleteDialogRef.current.querySelectorAll<HTMLElement>(
            FOCUSABLE_SELECTOR,
          ),
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDeleteModalOpen, deleteUserMutation.isPending]);

  const driveStatus = user?.driveStatus || 'NOT_CONNECTED';
  const isDriveConnected = driveStatus === 'CONNECTED';
  const isNeedsReconnect = driveStatus === 'NEEDS_RECONNECT';
  const isConfirmMatch = confirmInput.trim() === 'HAPUS';

  const handleDriveConnect = () => {
    if (isConnectingRef.current || isConnectingDrive) return;
    setDriveFeedback(null);

    const clientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID;
    if (!clientId) {
      setDriveFeedback({
        type: 'error',
        text: 'Konfigurasi VITE_GOOGLE_WEB_CLIENT_ID belum diatur.',
      });
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      setDriveFeedback({
        type: 'error',
        text: 'Google Identity Services belum siap. Silakan muat ulang halaman.',
      });
      return;
    }

    try {
      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: clientId,
        scope:
          'openid email profile https://www.googleapis.com/auth/drive.file',
        ux_mode: 'popup',
        prompt: 'consent', // Wajib consent agar refresh token Google selalu diperbarui
        callback: async (response) => {
          if (!isMountedRef.current) return;
          if (response.code) {
            isConnectingRef.current = true;
            setIsConnectingDrive(true);
            try {
              await loginWithCode(response.code);
              await refreshUser();
              await queryClient.invalidateQueries();
              if (isMountedRef.current) {
                setDriveFeedback({
                  type: 'success',
                  text: 'Izin Google Drive berhasil diperbarui!',
                });
              }
            } catch (err: unknown) {
              if (isMountedRef.current) {
                const msg =
                  err instanceof Error
                    ? err.message
                    : 'Gagal menghubungkan Google Drive.';
                setDriveFeedback({ type: 'error', text: msg });
              }
            } finally {
              isConnectingRef.current = false;
              if (isMountedRef.current) {
                setIsConnectingDrive(false);
              }
            }
          } else if (response.error) {
            setDriveFeedback({
              type: 'error',
              text: `Izin Google Drive tidak diberikan: ${response.error}`,
            });
          }
        },
        error_callback: () => {
          if (!isMountedRef.current) return;
          setDriveFeedback({
            type: 'error',
            text: 'Jendela otorisasi Google ditutup.',
          });
        },
      });

      client.requestCode();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuka Google login.';
      setDriveFeedback({ type: 'error', text: msg });
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !isConfirmMatch ||
      isDeletingRef.current ||
      deleteUserMutation.isPending
    ) {
      return;
    }

    isDeletingRef.current = true;
    setDeleteError(null);

    try {
      await deleteUserMutation.mutateAsync();
      if (!isMountedRef.current) return;
      setIsDeleteModalOpen(false);
      navigate('/login');
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal menghapus akun.';
      setDeleteError(msg);
    } finally {
      isDeletingRef.current = false;
    }
  };

  const themeHelperText =
    theme === 'system'
      ? `Mengikuti pengaturan sistem perangkat (Saat ini: ${systemTheme === 'dark' ? 'Gelap' : 'Terang'}).`
      : theme === 'dark'
        ? 'Mode Gelap aktif di browser ini.'
        : 'Mode Terang aktif di browser ini.';

  return (
    <div className="space-y-6">
      {/* Top Bar Navigasi & Header (Sesuai Frame 07A FigCraft) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-pill text-xs font-semibold text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            Pengaturan Akun
          </h1>
          <p className="text-xs text-muted sm:text-sm">
            Kelola profil pengguna, tema tampilan, integrasi Google Drive, dan keamanan
            akun Anda.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => logout()}
          className="self-start sm:self-auto"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar</span>
        </Button>
      </div>

      {/* Row 1: Profil Hero (7/12) + Preferensi Tampilan Light/Dark/System (5/12) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bagian 1: Profil Pengguna — Periwinkle / Deep Indigo Dark Hero Bento */}
        <Card
          variant="hero"
          radius="bento"
          className="flex flex-col justify-between gap-5 p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center gap-4">
            <UserAvatar
              name={user?.name}
              avatarUrl={user?.avatarUrl}
              sizeClassName="h-16 w-16 text-xl"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-xl font-bold text-primary">
                  {user?.name}
                </h2>
                <Badge variant="glass" className="px-2.5 py-0.5 text-[11px]">
                  Mahasiswa Magang
                </Badge>
              </div>
              <p className="mt-0.5 truncate text-sm text-primary/80 dark:text-secondary">
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-ds-md border border-border-subtle/50 bg-pill-glass px-4 py-3 text-xs text-primary">
            <span className="font-medium">
              Keamanan Sesi: Cookie HttpOnly · Rotasi Refresh Token Aktif
            </span>
            <span className="font-semibold tabular-nums">Aktif 30 Hari</span>
          </div>
        </Card>

        {/* Bagian 2: Preferensi Tampilan — Switcher Tema Light / Dark / System */}
        <Card
          variant="white"
          radius="bento"
          className="flex flex-col justify-between gap-4 p-6 lg:col-span-5"
        >
          <div>
            <h2 className="font-display text-base font-bold text-primary">
              Preferensi Tampilan
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Pilih mode warna sesuai kenyamanan membaca dan mencatat logbook.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Pilih tema tampilan"
            className="grid grid-cols-3 gap-2 rounded-pill border border-border-subtle bg-surface-subtle p-1.5"
          >
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setTheme(option.value)}
                  className={cn(
                    'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-pill border px-3 py-2 text-xs font-semibold transition',
                    'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-subtle',
                    isSelected
                      ? 'border-selected-border bg-selected-bg text-selected-ink shadow-xs'
                      : 'border-transparent text-secondary hover:text-primary',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-medium text-muted">
            {themeHelperText}
          </p>
        </Card>
      </div>

      {/* Row 2: Integrasi Google Drive */}
      <Card variant="white" radius="bento" className="space-y-4 p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
          <HardDrive className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Penyimpanan Google Drive</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-primary">
                Status Akses:
              </span>
              {isDriveConnected ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Terhubung</span>
                </Badge>
              ) : isNeedsReconnect ? (
                <Badge variant="warning">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Perlu Dihubungkan Ulang</span>
                </Badge>
              ) : (
                <Badge variant="neutral">Belum Terhubung</Badge>
              )}
              <Badge variant="neutral" className="text-[11px]">
                Scope drive.file
              </Badge>
            </div>

            <p className="max-w-xl text-xs leading-relaxed text-muted sm:text-sm">
              {isDriveConnected
                ? 'Foto dokumentasi logbook Anda tersimpan privat di folder DayDone di Google Drive pribadi Anda.'
                : isNeedsReconnect
                  ? 'Izin Google Drive terputus atau kedaluwarsa. Hubungkan ulang dengan memberi centang izin Google Drive agar dapat mengunggah foto.'
                  : 'Akses Google Drive belum diberikan. Hubungkan akun Google Drive untuk mulai mengunggah foto dokumentasi magang.'}
            </p>

            {driveFeedback && (
              <p
                role={driveFeedback.type === 'error' ? 'alert' : 'status'}
                className={cn(
                  'inline-block rounded-ds-xs px-3 py-1.5 text-xs font-semibold',
                  driveFeedback.type === 'error'
                    ? 'bg-danger-bg text-danger-ink'
                    : 'bg-success-bg text-success-ink',
                )}
              >
                {driveFeedback.text}
              </p>
            )}
          </div>

          <Button
            variant={
              isNeedsReconnect
                ? 'warning'
                : isDriveConnected
                  ? 'secondary'
                  : 'dark'
            }
            size="sm"
            onClick={handleDriveConnect}
            disabled={isConnectingDrive}
            className="shrink-0 self-start sm:self-auto"
          >
            {isConnectingDrive ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menghubungkan...</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isNeedsReconnect
                    ? 'Hubungkan Ulang'
                    : isDriveConnected
                      ? 'Perbarui Izin'
                      : 'Hubungkan Drive'}
                </span>
              </>
            )}
          </Button>
        </div>
      </Card>

      {/* Row 2b: Kalender Magang (Periode & Hari Kerja Rutin) */}
      <InternshipCalendarSection />

      {/* Row 3: Zona Berbahaya (Danger Zone) — Hapus Akun (Frame 07A) */}
      <Card variant="danger" radius="bento" className="space-y-4 p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-danger-ink">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>Zona Berbahaya</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-danger-ink">
              Hapus Akun Permanen
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-danger-ink/90 sm:text-sm">
              Tindakan ini akan menghapus akun, sesi, seluruh catatan logbook, dan
              metadata lampiran dari database secara permanen. File foto asli di Google
              Drive Anda tidak akan terhapus.
            </p>
          </div>

          <button
            ref={openDeleteTriggerRef}
            type="button"
            onClick={() => {
              setConfirmInput('');
              setDeleteError(null);
              setIsDeleteModalOpen(true);
            }}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-pill bg-danger-solid px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-92 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-danger-bg sm:self-auto"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Hapus Akun Saya</span>
          </button>
        </div>
      </Card>

      {/* Modal Dialog Konfirmasi Hapus Akun Ketat (Frame 07B FigCraft) */}
      {isDeleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={deleteTitleId}
          aria-describedby={deleteDescId}
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleteUserMutation.isPending) {
              setIsDeleteModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overscroll-contain"
        >
          <div
            ref={deleteDialogRef}
            className="dd-overlay-elevated w-full max-w-md space-y-4 rounded-hero border border-danger-border bg-card p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <Badge variant="danger" className="px-3 py-1 text-[11px]">
                Konfirmasi Hapus Akun · US-03
              </Badge>
              <button
                type="button"
                disabled={deleteUserMutation.isPending}
                onClick={() => setIsDeleteModalOpen(false)}
                aria-label="Tutup dialog konfirmasi hapus akun"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill bg-surface-subtle text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ds-md bg-danger-bg text-danger-ink">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3
                  id={deleteTitleId}
                  className="font-display text-lg font-bold leading-snug text-primary"
                >
                  Konfirmasi Hapus Akun
                </h3>
                <p className="text-xs font-semibold text-danger-ink">
                  Tindakan ini TIDAK dapat dibatalkan
                </p>
              </div>
            </div>

            <p id={deleteDescId} className="text-xs leading-relaxed text-secondary">
              Seluruh riwayat logbook, data akun, dan sesi login aktif Anda akan dihapus
              permanen dari server DayDone.
            </p>

            {/* Callout Jaminan Privasi Emerald (Frame 07B) */}
            <div className="flex items-start gap-2.5 rounded-ds-md border border-success-border bg-success-bg p-3.5 text-xs text-success-ink">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-success-solid"
                aria-hidden="true"
              />
              <span>
                <strong>Jaminan Privasi:</strong> Seluruh file foto asli di folder Google
                Drive/DayDone Anda tetap utuh dan tidak ikut dihapus.
              </span>
            </div>

            <div className="space-y-2 rounded-ds-md border border-border-subtle bg-surface-subtle/70 p-3.5">
              <label
                htmlFor="confirm-input"
                className="block text-xs font-semibold text-primary"
              >
                Ketik kata{' '}
                <span className="font-mono font-bold text-danger-ink">HAPUS</span>{' '}
                (huruf kapital persis) untuk melanjutkan:
              </label>
              <input
                ref={confirmInputRef}
                id="confirm-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    isConfirmMatch &&
                    !deleteUserMutation.isPending
                  ) {
                    e.preventDefault();
                    void handleDeleteAccount();
                  }
                }}
                placeholder="HAPUS"
                className="min-h-[44px] w-full rounded-ds-sm border border-danger-solid/45 bg-card px-3.5 py-2 font-mono text-sm tracking-wider text-primary placeholder:text-muted focus:border-danger-solid focus:outline-hidden focus:ring-2 focus:ring-danger-solid/25"
              />
            </div>

            {deleteError && (
              <p role="alert" className="text-xs font-semibold text-danger-ink">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteUserMutation.isPending}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => void handleDeleteAccount()}
                disabled={!isConfirmMatch || deleteUserMutation.isPending}
              >
                {deleteUserMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Hapus Akun Permanen</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
