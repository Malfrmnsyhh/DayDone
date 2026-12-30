import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '../ui/button.js';
import { Card } from '../ui/card.js';

interface NotFoundStateProps {
  title?: string;
  message?: string;
  backTo?: string;
  backText?: string;
}

export function NotFoundState({
  title = 'Logbook Tidak Ditemukan',
  message = 'Logbook yang Anda cari tidak ada atau mungkin sudah dihapus.',
  backTo = '/',
  backText = 'Kembali ke Dashboard',
}: NotFoundStateProps) {
  return (
    <Card variant="white" radius="bento" className="p-8 sm:p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-ds-md border border-bento-amber-border bg-bento-amber text-bento-amber-ink">
        <FileQuestion className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="font-display text-lg font-bold text-primary">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted leading-relaxed">
        {message}
      </p>
      <div className="mt-6">
        <Link to={backTo} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backText}</span>
        </Link>
      </div>
    </Card>
  );
}
