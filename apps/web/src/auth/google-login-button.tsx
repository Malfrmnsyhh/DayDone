import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from './auth-context.js';

export function GoogleLoginButton() {
  const { loginWithCode } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLoginClick = () => {
    setErrorMessage(null);

    const clientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID;
    if (!clientId) {
      setErrorMessage(
        'Konfigurasi VITE_GOOGLE_WEB_CLIENT_ID belum diatur di file .env apps/web.',
      );
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      setErrorMessage(
        'Google Identity Services belum siap atau koneksi terhambat. Silakan muat ulang halaman.',
      );
      return;
    }

    try {
      const client = window.google.accounts.oauth2.initCodeClient({
        client_id: clientId,
        scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
        ux_mode: 'popup',
        callback: async (response) => {
          if (response.code) {
            setIsSubmitting(true);
            try {
              await loginWithCode(response.code);
            } catch (err: unknown) {
              const msg =
                err instanceof Error ? err.message : 'Login Google gagal.';
              setErrorMessage(msg);
            } finally {
              setIsSubmitting(false);
            }
          } else if (response.error) {
            setErrorMessage(`Izin otorisasi ditolak: ${response.error}`);
          }
        },
        error_callback: () => {
          setErrorMessage('Jendela popup Google ditutup atau dibatalkan.');
        },
      });

      client.requestCode();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuka Google login.';
      setErrorMessage(msg);
    }
  };

  return (
    <div className="w-full space-y-3">
      <button
        type="button"
        onClick={handleLoginClick}
        disabled={isSubmitting}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-3 rounded-pill bg-action-primary-bg px-5 py-3 text-sm font-semibold text-action-primary-ink shadow-xs transition hover:opacity-92 active:opacity-85 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-action-primary-ink" aria-hidden="true" />
            <span>Menghubungkan akun Google...</span>
          </>
        ) : (
          <>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white shadow-2xs">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            </span>
            <span>Masuk dengan Google</span>
          </>
        )}
      </button>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-ds-sm border border-danger-solid/30 bg-danger-bg px-3.5 py-3 text-xs font-medium text-danger-ink"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger-solid"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
