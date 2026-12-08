import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  mobileSheet?: boolean;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  description,
  mobileSheet = false,
  maxWidthClass = 'md:max-w-[640px]',
  children,
  footer,
}) => {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const getFocusable = () => {
      const root = dialogRef.current;
      if (!root) return [];
      const selector =
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
      );
    };

    const rafId = window.requestAnimationFrame(() => {
      const root = dialogRef.current;
      if (!root) return;
      if (root.contains(document.activeElement)) return;
      const focusables = getFocusable();
      const bodyControl = focusables.find((el) => !el.dataset.dialogClose);
      (bodyControl ?? focusables[0] ?? root).focus();
    });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = getFocusable();
        if (focusables.length === 0) {
          e.preventDefault();
          root.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || !root.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !root.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex justify-center bg-[var(--color-backdrop)] backdrop-blur-sm overscroll-contain ds-animate-backdrop',
        mobileSheet
          ? 'items-end md:items-center p-0 md:p-4'
          : 'items-center p-4'
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cn(
          'w-full bg-[var(--color-surface-card)] text-[var(--color-text-primary)] border border-[var(--color-border-default)] shadow-xl flex flex-col max-h-[90vh] focus:outline-none',
          mobileSheet
            ? 'rounded-t-lg rounded-b-none md:rounded-lg ds-animate-sheet md:ds-animate-modal'
            : 'rounded-lg ds-animate-modal',
          maxWidthClass
        )}
      >
        {mobileSheet && (
          <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-[var(--color-border-default)]" />
          </div>
        )}

        <header className="flex items-start justify-between gap-4 p-5 border-b border-[var(--color-border-subtle)]">
          <div className="flex flex-col gap-1 min-w-0">
            <h2
              id={titleId}
              className="text-lg font-bold leading-[27px] text-[var(--color-text-primary)]"
            >
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            data-dialog-close="true"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="size-8 inline-flex items-center justify-center rounded-full bg-[var(--color-surface-nested)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors duration-150 ds-focus-ring shrink-0"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div
          className={cn(
            'p-5 md:p-6 overflow-y-auto overscroll-contain flex-1',
            mobileSheet && !footer && 'pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-6'
          )}
        >
          {children}
        </div>

        {footer && (
          <footer
            className={cn(
              'flex items-center justify-end gap-2 p-4 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-faint)] rounded-b-lg',
              mobileSheet && 'pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-4'
            )}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
};
