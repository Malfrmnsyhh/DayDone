import type { DriveStatus } from '@daydone/shared';
import {
  BarChart3,
  BookOpen,
  Home,
  LogOut,
  Menu,
  Settings,
  Tags,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/auth-context.js';
import { cn } from '../../lib/cn.js';
import { UserAvatar } from '../user-avatar.js';

export type NavItemId = 'home' | 'logs' | 'recap' | 'tags' | 'settings';

interface NavItem {
  id: NavItemId;
  label: string;
  to: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'home',
    label: 'Beranda',
    to: '/',
    icon: Home,
  },
  {
    id: 'logs',
    label: 'Logbook',
    to: '/logs',
    icon: BookOpen,
  },
  {
    id: 'recap',
    label: 'Rekap',
    to: '/recap',
    icon: BarChart3,
  },
  {
    id: 'tags',
    label: 'Tag & Kategori',
    to: '/tags',
    icon: Tags,
  },
  {
    id: 'settings',
    label: 'Pengaturan',
    to: '/settings',
    icon: Settings,
  },
];

export function getActiveNavId(pathname: string): NavItemId {
  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    return 'settings';
  }
  if (pathname === '/tags' || pathname.startsWith('/tags/')) {
    return 'tags';
  }
  if (pathname === '/recap' || pathname.startsWith('/recap/')) {
    return 'recap';
  }
  if (pathname === '/logs' || pathname.startsWith('/logs/')) {
    return 'logs';
  }
  return 'home';
}

function getDriveMiniCardConfig(status?: DriveStatus) {
  switch (status) {
    case 'CONNECTED':
      return {
        label: 'Drive Terhubung',
        detail: 'Folder Google Drive/DayDone',
        cardClassName: 'bg-success-bg text-success-ink border-success-border',
        dotClassName: 'bg-success-solid',
      };
    case 'NEEDS_RECONNECT':
      return {
        label: 'Perlu Hubungkan Ulang',
        detail: 'Token Drive kedaluwarsa',
        cardClassName: 'bg-warning-bg text-warning-ink border-warning-border',
        dotClassName: 'bg-warning-solid',
      };
    default:
      return {
        label: 'Belum Terhubung',
        detail: 'Aktifkan di Pengaturan',
        cardClassName: 'bg-surface-subtle text-secondary border-border-subtle',
        dotClassName: 'bg-muted',
      };
  }
}

interface SidebarContentProps {
  activeNavId: NavItem['id'];
  driveStatus?: DriveStatus;
  userName?: string | null;
  userEmail?: string | null;
  userAvatarUrl?: string | null;
  onNavigate?: () => void;
  onLogout: () => void;
  navLabel: string;
}

function SidebarContent({
  activeNavId,
  driveStatus,
  userName,
  userEmail,
  userAvatarUrl,
  onNavigate,
  onLogout,
  navLabel,
}: SidebarContentProps) {
  const driveCard = getDriveMiniCardConfig(driveStatus);

  return (
    <div className="flex h-full flex-col">
      {/* Navigasi Utama (Komponen 06B) */}
      <nav aria-label={navLabel} className="mt-6 flex-1">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNavId === item.id;

            return (
              <li key={item.id}>
                <Link
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] items-center justify-between gap-3 rounded-pill border px-4 py-2.5 text-sm transition',
                    'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                    isActive
                      ? 'border-selected-border bg-selected-bg font-semibold text-selected-ink shadow-xs'
                      : 'border-transparent font-medium text-secondary hover:bg-surface-subtle hover:text-primary',
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-selected-ink' : 'text-muted',
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-bento-periwinkle dark:bg-accent"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bagian Bawah Sidebar: Status Drive, Profil & Keluar */}
      <div className="mt-6 space-y-3 border-t border-border-subtle pt-4">
        {/* Mini Card Status Google Drive */}
        <div
          className={cn(
            'rounded-ds-md border px-3.5 py-3',
            driveCard.cardClassName,
          )}
        >
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn('h-2 w-2 shrink-0 rounded-full', driveCard.dotClassName)}
            />
            <span className="text-xs font-semibold leading-tight">
              {driveCard.label}
            </span>
          </div>
          <p className="mt-1 pl-4 text-[11px] leading-tight opacity-85">
            {driveCard.detail}
          </p>
        </div>

        {/* Profil Akun */}
        <div className="flex items-center gap-2.5 rounded-ds-md bg-surface-subtle/70 px-3 py-2.5">
          <UserAvatar
            name={userName}
            avatarUrl={userAvatarUrl}
            sizeClassName="h-9 w-9 text-xs"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-primary leading-tight">
              {userName || 'Pengguna DayDone'}
            </p>
            <p className="truncate text-[11px] text-muted leading-tight mt-0.5">
              {userEmail}
            </p>
          </div>
        </div>

        {/* Tombol Keluar */}
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onLogout();
          }}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-pill border border-border-default bg-card px-4 py-2.5 text-xs font-semibold text-secondary shadow-2xs transition hover:border-danger-solid/30 hover:bg-danger-bg hover:text-danger-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname, hash } = useLocation();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const appShellRef = useRef<HTMLDivElement>(null);
  const openMenuButtonRef = useRef<HTMLButtonElement>(null);
  const closeDrawerButtonRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpenRef = useRef(false);

  // Scroll ke atas halaman saat rute berpindah (atau ke anchor daftar logbook bila ada)
  useEffect(() => {
    if (hash) {
      const targetId = hash.replace(/^#/, '');
      const targetEl = document.getElementById(targetId);
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  // Tutup drawer otomatis saat berpindah rute atau viewport membesar ke desktop (>= 1024px)
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsDrawerOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  // Kelola inert, scroll lock, Escape key, serta pemindahan & pengembalian fokus drawer mobile
  useEffect(() => {
    const shellEl = appShellRef.current as (HTMLDivElement & { inert: boolean }) | null;

    if (isDrawerOpen) {
      wasDrawerOpenRef.current = true;
      if (shellEl) shellEl.inert = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      closeDrawerButtonRef.current?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setIsDrawerOpen(false);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = previousOverflow;
        if (shellEl) shellEl.inert = false;
      };
    }

    if (shellEl) shellEl.inert = false;
    if (wasDrawerOpenRef.current) {
      wasDrawerOpenRef.current = false;
      openMenuButtonRef.current?.focus();
    }
  }, [isDrawerOpen]);

  const activeNavId = getActiveNavId(pathname);

  return (
    <>
      <div
        ref={appShellRef}
        className="flex min-h-screen flex-col bg-canvas text-primary lg:flex-row"
      >
        {/* Tautan Aksesibilitas: Lewati ke konten utama */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-pill focus:bg-action-primary-bg focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-action-primary-ink focus:shadow-md focus:outline-hidden focus:ring-2 focus:ring-accent"
        >
          Lewati ke konten utama
        </a>

        {/* Fixed Left Sidebar (Desktop >= 1024px, lebar 256px) */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-card lg:px-4 lg:py-5">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-ds-md px-1 py-1 transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-md border border-logo-border bg-logo-bg font-display text-sm font-bold tracking-tight text-logo-ink shadow-xs">
              DD
            </div>
            <div className="min-w-0">
              <span className="block font-display text-base font-bold leading-tight tracking-tight text-primary">
                DayDone
              </span>
              <span className="block text-[11px] font-medium leading-tight text-muted">
                Web Dashboard
              </span>
            </div>
          </Link>

          <SidebarContent
            activeNavId={activeNavId}
            driveStatus={user?.driveStatus}
            userName={user?.name}
            userEmail={user?.email}
            userAvatarUrl={user?.avatarUrl}
            onLogout={() => logout()}
            navLabel="Utama"
          />
        </aside>

        {/* Mobile & Tablet Top Bar (< 1024px) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border-subtle bg-card/90 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              ref={openMenuButtonRef}
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Buka menu"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-pill border border-border-subtle bg-card text-primary transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-ds-sm px-1 py-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-ds-sm border border-logo-border bg-logo-bg font-display text-xs font-bold text-logo-ink shadow-xs">
                DD
              </div>
              <span className="font-display text-base font-bold tracking-tight text-primary">
                DayDone
              </span>
            </Link>
          </div>

          <Link
            to="/settings"
            aria-label="Buka pengaturan akun"
            className="inline-flex h-11 w-11 items-center justify-center rounded-pill transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <UserAvatar
              name={user?.name}
              avatarUrl={user?.avatarUrl}
              sizeClassName="h-9 w-9 text-xs"
            />
          </Link>
        </header>

        {/* Area Konten Utama + Footer */}
        <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 focus:outline-hidden sm:px-6 lg:px-8 lg:py-8"
          >
            <Outlet />
          </main>

          <footer className="border-t border-border-subtle bg-card/60 py-4 text-center text-xs text-muted">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
              <p>
                DayDone &copy; {new Date().getFullYear()} &mdash; Logbook Magang Harian
              </p>
              <p className="text-[11px] text-muted">
                Foto tersimpan privat di Google Drive pribadi Anda
              </p>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer Overlay */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            data-testid="mobile-drawer-backdrop"
            aria-hidden="true"
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu utama"
            className="dd-overlay-elevated fixed inset-y-0 left-0 z-50 flex w-[min(288px,85dvw)] flex-col border-r border-border-default bg-card px-4 py-5"
          >
            <div className="flex items-center justify-between gap-2">
              <Link
                to="/"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-2.5 rounded-ds-md px-1 py-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-md border border-logo-border bg-logo-bg font-display text-sm font-bold text-logo-ink shadow-xs">
                  DD
                </div>
                <div className="min-w-0">
                  <span className="block font-display text-base font-bold leading-tight text-primary">
                    DayDone
                  </span>
                  <span className="block text-[11px] font-medium leading-tight text-muted">
                    Web Dashboard
                  </span>
                </div>
              </Link>

              <button
                ref={closeDrawerButtonRef}
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-pill border border-border-subtle bg-surface-subtle text-primary transition hover:bg-border-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <SidebarContent
              activeNavId={activeNavId}
              driveStatus={user?.driveStatus}
              userName={user?.name}
              userEmail={user?.email}
              userAvatarUrl={user?.avatarUrl}
              onNavigate={() => setIsDrawerOpen(false)}
              onLogout={() => logout()}
              navLabel="Utama mobile"
            />
          </div>
        </div>
      )}
    </>
  );
}
