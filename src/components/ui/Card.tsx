import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: 'default' | 'glass' | 'nested';
}

export const Card = React.forwardRef<HTMLElement, CardProps>(
  ({ className, variant = 'default', ...props }, ref) => (
    <article
      ref={ref}
      className={cn(
        'rounded-lg text-[var(--color-text-primary)] transition-[border-color,box-shadow,background-color] duration-150',
        variant === 'glass'
          ? 'ds-active-glass border border-[var(--color-border-default)]'
          : variant === 'nested'
          ? 'bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)]'
          : 'ds-card-glass',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <header className={cn('flex flex-col gap-1 p-6 pb-0', className)} {...props} />;

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  ...props
}) => (
  <h3
    className={cn('text-lg font-bold leading-[27px] text-[var(--color-text-primary)]', className)}
    {...props}
  />
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className,
  ...props
}) => (
  <p
    className={cn('text-sm leading-[21px] text-[var(--color-text-secondary)]', className)}
    {...props}
  />
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('p-6 pt-4', className)} {...props} />;

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => (
  <footer
    className={cn(
      'flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--color-border-subtle)]',
      className
    )}
    {...props}
  />
);
