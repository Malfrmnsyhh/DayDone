import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn.js';

export type CardVariant =
  | 'white'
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
  white: 'border border-border-subtle bg-card text-primary shadow-2xs',
  periwinkle: 'bg-bento-periwinkle text-primary',
  amber: 'bg-bento-amber text-primary',
  sky: 'bg-bento-sky text-primary',
  lilac: 'bg-bento-lilac text-primary',
  subtle: 'border border-border-subtle bg-surface-subtle text-primary',
  success: 'bg-success-bg text-success-ink',
  warning: 'border border-warning-solid/30 bg-warning-bg text-warning-ink',
  danger: 'border border-danger-solid/40 bg-danger-bg text-danger-ink',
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
