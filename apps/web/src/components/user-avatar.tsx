import { useEffect, useState } from 'react';
import { cn } from '../lib/cn.js';

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  className?: string;
  sizeClassName?: string;
}

export function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (name.trim()[0] || '?').toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  className = '',
  sizeClassName = 'h-8 w-8 text-xs',
}: UserAvatarProps) {
  const [imageError, setImageError] = useState(false);

  // Reset status error bila URL avatar berubah
  useEffect(() => {
    setImageError(false);
  }, [avatarUrl]);

  if (avatarUrl && !imageError) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Avatar pengguna'}
        referrerPolicy="no-referrer"
        onError={() => setImageError(true)}
        className={cn(
          sizeClassName,
          'rounded-full border-2 border-card object-cover ring-1 ring-border-subtle',
          className,
        )}
      />
    );
  }

  const initials = getInitials(name);

  return (
    <div
      aria-label={name || 'Avatar pengguna'}
      className={cn(
        sizeClassName,
        'flex items-center justify-center rounded-full border-2 border-card bg-bento-periwinkle font-display font-bold text-bento-periwinkle-ink ring-1 ring-bento-periwinkle-border select-none',
        className,
      )}
    >
      {initials}
    </div>
  );
}
