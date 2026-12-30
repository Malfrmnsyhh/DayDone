import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, HardDrive, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/auth-context.js';
import { cn } from '../../lib/cn.js';
import { Button } from '../ui/button.js';

interface DriveBannerProps {
  className?: string;
}

export function DriveBanner({ className = '' }: DriveBannerProps) {
  const { user, loginWithCode, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Jangan tampilkan banner jika user tidak ada atau Drive sudah terhubung (CONNECTED)
  if (!user || user.driveStatus === 'CONNECTED') {
    return null;
  }

  const isReconnect = user.driveStatus === 'NEEDS_RECONNECT';

  const handleConnectClick = () => {
    if (isConnecting) return;
    setErrorMessage(null);

    const clientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID;
    if (!clientId) {
      setErrorMessage(
        'Konfigurasi VITE_GOOGLE_WEB_CLIENT_ID belum diatur.',
      );
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      setErrorMessage(
        'Google Identity Services belum siap. Silakan muat ulang halaman.',
      );
      return;
    }

    try {
      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: clientId,
        scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
        ux_mode: 'popup',
        prompt: 'consent', // Wajib consent agar Google selalu mengembalikan refresh token baru
        callback: async (response) => {
          if (!isMountedRef.current) return;
          if (response.code) {
            setIsConnecting(true);
            try {
              await loginWithCode(response.code);
              await refreshUser();
              await queryClient.invalidateQueries();
            } catch (err: unknown) {
              if (!isMountedRef.current) return;
              const msg =
                err instanceof Error
                  ? err.message
                  : 'Gagal menghubungkan Google Drive.';
              setErrorMessage(msg);
            } finally {
              if (isMountedRef.current) {
                setIsConnecting(false);
              }
            }
          } else if (response.error) {
            setErrorMessage(
              `Izin Google Drive tidak diberikan: ${response.error}`,
            );
          }
        },
        error_callback: () => {
          if (!isMountedRef.current) return;
          setErrorMessage('Jendela otorisasi Google ditutup.');
        },
      });

      client.requestCode();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memproses otorisasi Google.';
      setErrorMessage(msg);
    }
  };

  return (
    <div
      role="alert"
      className={cn(
        'dd-card-elevated rounded-bento border p-4 sm:p-5 transition',
        isReconnect
          ? 'border-warning-border bg-warning-bg text-warning-ink'
          : 'border-bento-sky-border bg-bento-sky text-bento-sky-ink',
        className,
      )}
    >
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={cn(
              'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-sm border border-border-subtle/40 bg-pill-glass',
              isReconnect ? 'text-warning-ink' : 'text-bento-sky-ink',
            )}
          >
            {isReconnect ? (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold leading-snug">
              {isReconnect
                ? 'Akses Google Drive Perlu Dihubungkan Ulang'
                : 'Akses Google Drive Belum Terhubung'}
            </h4>
            <p
              className={cn(
                'mt-1 text-xs leading-relaxed sm:text-sm',
                isReconnect ? 'text-warning-ink/90' : 'opacity-90',
              )}
            >
              {isReconnect
                ? 'Sesi atau izin Google Drive telah kedaluwarsa. Hubungkan ulang dengan memberi centang izin Google Drive agar foto lampiran dapat disimpan.'
                : 'DayDone menyimpan foto dokumentasi langsung di folder Google Drive pribadi Anda. Hubungkan akun dan centang izin Drive untuk mulai mengunggah foto.'}
            </p>
            {errorMessage && (
              <p className="mt-2 inline-block rounded-ds-xs bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-ink">
                {errorMessage}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 pt-1 sm:pt-0">
          <Button
            variant={isReconnect ? 'warning' : 'primary'}
            size="sm"
            onClick={handleConnectClick}
            disabled={isConnecting}
            className="w-full sm:w-auto sm:text-sm"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menghubungkan...</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isReconnect
                    ? 'Hubungkan Ulang Drive'
                    : 'Hubungkan Google Drive'}
                </span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
