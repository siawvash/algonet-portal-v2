import React from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  className?: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  id,
  label,
  required,
  error,
  helperText,
  className,
  headerExtra,
  children,
}) => {
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const describedBy = error ? errorId : helperText ? helperId : undefined;

  const renderedChildren = describedBy
    ? React.Children.map(children, (child) => {
        if (!React.isValidElement<Record<string, unknown>>(child)) return child;
        const isFormControl =
          child.type === Input ||
          child.type === Textarea ||
          child.type === Select ||
          child.type === 'input' ||
          child.type === 'textarea' ||
          child.type === 'select' ||
          child.props.id === id;
        if (!isFormControl) return child;
        const existing = child.props['aria-describedby'] as string | undefined;
        const nextDescribedBy = existing
          ? existing.includes(describedBy)
            ? existing
            : `${existing} ${describedBy}`
          : describedBy;
        return React.cloneElement(child, {
          'aria-describedby': nextDescribedBy,
        });
      })
    : children;

  return (
    <div className={cn('flex flex-col gap-2 w-full', className)}>
      <div className="flex items-center justify-between gap-2 min-h-[21px]">
        <label
          htmlFor={id}
          className="text-sm leading-[21px] font-medium text-[var(--color-text-primary)] select-none"
        >
          {label}
          {required && (
            <span className="text-[var(--color-semantic-error)] ms-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {headerExtra}
      </div>
      {renderedChildren}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs leading-[18px] text-[var(--color-semantic-error-text)] font-semibold"
        >
          <AlertCircle className="size-3.5 shrink-0 text-[var(--color-semantic-error)]" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : (
        helperText && (
          <p id={helperId} className="text-xs leading-[18px] text-[var(--color-text-muted)]">
            {helperText}
          </p>
        )
      )}
    </div>
  );
};

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: 'mini' | 'sm' | 'default' | 'lg';
  roundness?: 'default' | 'round';
  error?: boolean;
  startIcon?: React.ReactNode;
  endAdornment?: React.ReactNode;
}

const INPUT_SIZE_MAP = {
  mini: 'h-7 px-2.5 text-xs leading-[18px] rounded-sm',
  sm: 'h-8 px-3 text-sm leading-[21px] rounded-md',
  default: 'h-10 px-3.5 py-2 text-sm leading-[21px] rounded-md',
  lg: 'h-11 px-4 text-sm leading-[21px] rounded-md',
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      inputSize = 'default',
      roundness = 'default',
      error = false,
      startIcon,
      endAdornment,
      disabled,
      ...props
    },
    ref
  ) => {
    const inputEl = (
      <input
        ref={ref}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          'box-border w-full bg-[var(--color-surface-card)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]',
          'transition-[border-color,box-shadow,background-color] duration-150 ease-standard',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-2 border-[var(--color-semantic-error)] ds-focus-error'
            : 'border border-[var(--color-border-default)] focus-visible:border-[var(--color-border-focus)] ds-focus-ring',
          INPUT_SIZE_MAP[inputSize],
          roundness === 'round' && 'rounded-full',
          startIcon && 'ps-10',
          endAdornment && 'pe-10',
          className
        )}
        {...props}
      />
    );

    if (!startIcon && !endAdornment) {
      return inputEl;
    }

    return (
      <div className="relative flex items-center w-full">
        {startIcon && (
          <span className="pointer-events-none absolute start-3.5 inline-flex items-center text-[var(--color-text-muted)]">
            {startIcon}
          </span>
        )}
        {inputEl}
        {endAdornment && (
          <span className="absolute end-2.5 inline-flex items-center">
            {endAdornment}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  roundness?: 'default' | 'round';
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, roundness = 'default', error = false, disabled, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          'box-border w-full min-h-[82px] p-3.5 bg-[var(--color-surface-card)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]',
          'text-sm leading-[21px] text-start resize-y',
          'transition-[border-color,box-shadow,background-color] duration-150 ease-standard',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-2 border-[var(--color-semantic-error)] ds-focus-error'
            : 'border border-[var(--color-border-default)] focus-visible:border-[var(--color-border-focus)] ds-focus-ring',
          roundness === 'round' ? 'rounded-topbar' : 'rounded-md',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error = false, disabled, children, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          disabled={disabled}
          aria-invalid={error || undefined}
          className={cn(
            'box-border appearance-none w-full h-10 ps-3.5 pe-9 bg-[var(--color-surface-card)] text-[var(--color-text-primary)]',
            'text-sm leading-[21px] rounded-md',
            'transition-[border-color,box-shadow,background-color] duration-150 ease-standard',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error
              ? 'border-2 border-[var(--color-semantic-error)] ds-focus-error'
              : 'border border-[var(--color-border-default)] focus-visible:border-[var(--color-border-focus)] ds-focus-ring',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none size-4 text-[var(--color-text-muted)] absolute end-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    );
  }
);
Select.displayName = 'Select';
