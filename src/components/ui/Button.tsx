import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'inverted';

export type ButtonSize = 'mini' | 'sm' | 'default' | 'lg' | 'xl';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  roundness?: 'default' | 'round';
  loading?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'ds-btn-primary text-[var(--color-text-on-accent)] border border-transparent ds-focus-ring',
  secondary:
    'ds-btn-secondary text-[var(--color-text-primary)] border border-[var(--color-border-default)] ds-focus-ring',
  outline:
    'ds-btn-outline border border-[var(--color-border-default)] text-[var(--color-text-primary)] ds-focus-ring',
  ghost:
    'bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-ghost-hover)] hover:text-[var(--color-text-primary)] ds-focus-ring',
  destructive:
    'ds-btn-destructive text-[var(--color-text-on-solid)] border border-transparent ds-focus-error',
  inverted:
    'ds-btn-primary text-[var(--color-text-on-accent)] border border-transparent ds-focus-ring',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  mini: 'h-7 px-2.5 text-xs leading-[18px] gap-1.5 rounded-sm',
  sm: 'h-[34px] px-3.5 text-sm leading-[21px] gap-1.5 rounded-md',
  default: 'h-[40px] px-4 text-sm leading-[21px] gap-2 rounded-md',
  lg: 'h-[44px] px-6 text-sm leading-[21px] gap-2 rounded-md',
  xl: 'h-12 px-8 text-base leading-6 gap-3 rounded-md',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'default',
      roundness = 'default',
      loading = false,
      disabled,
      icon,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center font-medium select-none whitespace-nowrap',
          'transition-[transform,background,background-color,border-color,box-shadow,opacity,color] duration-150 ease-standard active:scale-[0.97]',
          'disabled:bg-none disabled:shadow-none disabled:bg-[var(--color-surface-muted)] disabled:text-[var(--color-text-disabled)] disabled:border-[var(--color-border-subtle)] disabled:cursor-not-allowed disabled:opacity-100 disabled:active:scale-100',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          roundness === 'round' && 'rounded-full',
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          icon && <span className="inline-flex shrink-0">{icon}</span>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
