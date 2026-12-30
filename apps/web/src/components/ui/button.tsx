import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn.js';

export type ButtonVariant =
  | 'primary'
  | 'dark'
  | 'accent'
  | 'secondary'
  | 'soft-periwinkle'
  | 'danger'
  | 'danger-soft'
  | 'emerald'
  | 'warning';

export type ButtonSize = 'md' | 'sm' | 'icon';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-action-primary-bg text-action-primary-ink hover:opacity-92 active:opacity-85 shadow-xs',
  dark:
    'bg-action-primary-bg text-action-primary-ink hover:opacity-92 active:opacity-85 shadow-xs',
  accent:
    'bg-action-primary-bg text-action-primary-ink hover:opacity-92 active:opacity-85 shadow-xs',
  secondary:
    'border border-border-default bg-card text-primary hover:bg-surface-subtle shadow-2xs',
  'soft-periwinkle':
    'border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink hover:opacity-92 active:opacity-85',
  danger:
    'bg-danger-solid text-on-solid hover:opacity-92 active:opacity-85 shadow-xs',
  'danger-soft':
    'border border-danger-border bg-danger-bg text-danger-ink hover:opacity-90',
  emerald:
    'bg-success-solid text-success-solid-ink hover:opacity-92 active:opacity-85 shadow-xs',
  warning:
    'bg-warning-solid text-warning-solid-ink hover:opacity-92 active:opacity-85 shadow-xs',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[44px] px-5 py-2.5 text-sm gap-2',
  sm: 'min-h-[44px] px-4 py-2 text-xs gap-1.5',
  icon: 'h-11 w-11 p-0',
};

export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    'inline-flex items-center justify-center rounded-pill font-semibold transition cursor-pointer select-none',
    'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      data-slot="button"
      type={type}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  );
}
