import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn.js';

export type CardVariant =
  | 'white'
  | 'hero'
  | 'periwinkle'
  | 'amber'
  | 'sky'
  | 'lilac'
  | 'subtle'
  | 'success'
  | 'warning'
  | 'danger';

export type CardRadius = 'bento' | 'hero' | 'md';

const VARIANT_CLASSES: Record<CardVariant, string> = {
  white: 'border border-border-subtle bg-card text-primary dd-card-elevated',
  hero: 'border border-hero-border bg-hero-bg text-primary dd-card-elevated',
  periwinkle:
    'border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink dd-card-elevated',
  amber:
    'border border-bento-amber-border bg-bento-amber text-bento-amber-ink dd-card-elevated',
  sky: 'border border-bento-sky-border bg-bento-sky text-bento-sky-ink dd-card-elevated',
  lilac:
    'border border-bento-lilac-border bg-bento-lilac text-bento-lilac-ink dd-card-elevated',
  subtle: 'border border-border-subtle bg-surface-subtle text-primary',
  success:
    'border border-success-border bg-success-bg text-success-ink dd-card-elevated',
  warning:
    'border border-warning-border bg-warning-bg text-warning-ink dd-card-elevated',
  danger:
    'border border-danger-border bg-danger-bg text-danger-ink dd-card-elevated',
};

const RADIUS_CLASSES: Record<CardRadius, string> = {
  bento: 'rounded-bento',
  hero: 'rounded-hero',
  md: 'rounded-ds-md',
};

export interface CardProps extends ComponentProps<'div'> {
  variant?: CardVariant;
  radius?: CardRadius;
}

export function Card({
  variant = 'white',
  radius = 'bento',
  className,
  ...props
}: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(VARIANT_CLASSES[variant], RADIUS_CLASSES[radius], className)}
      {...props}
    />
  );
}
