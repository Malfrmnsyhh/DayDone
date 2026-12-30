import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn.js';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'glass'
  | 'periwinkle';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'border border-success-border/80 bg-success-bg text-success-ink',
  warning: 'border border-warning-border/80 bg-warning-bg text-warning-ink',
  danger: 'border border-danger-border/80 bg-danger-bg text-danger-ink',
  neutral:
    'border border-border-default bg-surface-subtle text-secondary',
  glass:
    'border border-border-subtle/50 bg-pill-glass text-primary backdrop-blur-xs',
  periwinkle:
    'border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
  neutral: 'bg-muted',
  glass: 'bg-accent',
  periwinkle: 'bg-accent',
};

export interface BadgeProps extends ComponentProps<'span'> {
  variant?: BadgeVariant;
  dot?: boolean;
}

export function Badge({
  variant = 'neutral',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold leading-tight',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('h-2 w-2 shrink-0 rounded-full', DOT_CLASSES[variant])}
        />
      )}
      {children}
    </span>
  );
}
