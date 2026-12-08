import React from 'react';
import { cn } from '../../utils/cn';

export type BadgeVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'highlight'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'neutral'
  | 'glass'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  roundness?: 'default' | 'round';
  icon?: React.ReactNode;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  primary:
    'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border border-transparent',
  secondary:
    'bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] border border-[var(--color-border-default)]',
  accent:
    'bg-[var(--color-accent-primary-bg)] text-[var(--color-accent-primary)] border border-[var(--color-accent-primary-border)]',
  highlight:
    'bg-[var(--color-accent-secondary-bg)] text-[var(--color-accent-secondary)] border border-[var(--color-accent-secondary-border)]',
  outline:
    'border border-[var(--color-border-default)] bg-transparent text-[var(--color-text-primary)]',
  ghost:
    'bg-transparent text-[var(--color-text-secondary)]',
  destructive:
    'bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] border border-[var(--color-semantic-error-border)]',
  neutral:
    'bg-[var(--color-surface-nested)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)]',
  glass:
    'ds-active-glass text-[var(--color-text-primary)] border border-[var(--color-border-default)]',
  success:
    'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success)] border border-[var(--color-semantic-success-border)]',
  warning:
    'bg-[var(--color-semantic-warning-bg)] text-[var(--color-semantic-warning)] border border-[var(--color-semantic-warning-border)]',
  danger:
    'bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] border border-[var(--color-semantic-error-border)]',
  info:
    'bg-[var(--color-semantic-info-bg)] text-[var(--color-semantic-info)] border border-[var(--color-semantic-info-border)]',
};

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'neutral',
  roundness = 'round',
  icon,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center gap-1.5 h-[24px] px-2.5 py-0.5 text-xs leading-[18px] font-medium whitespace-nowrap',
        roundness === 'round' ? 'rounded-full' : 'rounded-sm',
        BADGE_VARIANTS[variant],
        className
      )}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
};
