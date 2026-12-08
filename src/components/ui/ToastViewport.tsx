import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../../types/portal';
import { cn } from '../../utils/cn';

interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastViewport: React.FC<ToastViewportProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 start-5 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'relative overflow-hidden pointer-events-auto flex items-start gap-3 p-3.5 rounded-md border shadow-xl ds-animate-toast',
            'ds-chrome-popover text-[var(--color-text-primary)] border-[var(--color-border-strong)]'
          )}
        >
          <span className="mt-0.5 shrink-0">
            {toast.tone === 'error' ? (
              <AlertCircle
                className="size-4 text-[var(--color-semantic-error)]"
                aria-hidden="true"
              />
            ) : toast.tone === 'secondary' ? (
              <AlertTriangle
                className="size-4 text-[var(--color-semantic-warning)]"
                aria-hidden="true"
              />
            ) : toast.tone === 'neutral' ? (
              <Info
                className="size-4 text-[var(--color-semantic-info)]"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="size-4 text-[var(--color-semantic-success)]"
                aria-hidden="true"
              />
            )}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold leading-[21px] text-[var(--color-text-primary)]">
              {toast.title}
            </p>
            {toast.description && (
              <p className="text-xs leading-[18px] text-[var(--color-text-secondary)] mt-0.5">
                {toast.description}
              </p>
            )}
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  onDismiss(toast.id);
                }}
                className="mt-2 h-7 px-2.5 rounded-full border border-[var(--color-accent-primary-border)] bg-[var(--color-accent-primary-bg)] text-[var(--color-accent-primary)] hover:brightness-110 text-xs font-semibold inline-flex items-center gap-1 transition-colors ds-focus-ring"
              >
                {toast.action.label}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="بستن اعلان"
            className="relative after:content-[''] after:absolute after:-inset-1.5 size-7 inline-flex items-center justify-center rounded-full opacity-70 hover:opacity-100 transition-opacity ds-focus-ring shrink-0"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>

          <span
            aria-hidden="true"
            className={cn(
              'absolute bottom-0 inset-x-0 h-[2px] opacity-65 ds-toast-progress',
              toast.tone === 'error'
                ? 'bg-[var(--color-semantic-error)]'
                : toast.tone === 'secondary'
                ? 'bg-[var(--color-semantic-warning)]'
                : toast.tone === 'neutral'
                ? 'bg-[var(--color-semantic-info)]'
                : 'bg-[var(--color-semantic-success)]'
            )}
          />
        </div>
      ))}
    </div>
  );
};
