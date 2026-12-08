import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';

export interface SlidingTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

interface SlidingTabsProps<T extends string> {
  items: readonly SlidingTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
  buttonClassName?: string;
}

export function SlidingTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className,
  buttonClassName,
}: SlidingTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasMeasuredRef = useRef(false);
  const labelsKey = items.map((i) => `${i.id}:${i.label}`).join('|');

  const [indicator, setIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
    animate: boolean;
  }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
    animate: false,
  });

  const measure = useCallback(
    (animate: boolean) => {
      const container = containerRef.current;
      const activeBtn = btnRefs.current[value];
      if (!container || !activeBtn) return;

      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      if (bRect.width === 0 || bRect.height === 0) return;

      const left = bRect.left - cRect.left - container.clientLeft + container.scrollLeft;
      const top = bRect.top - cRect.top - container.clientTop + container.scrollTop;

      setIndicator({
        left,
        top,
        width: bRect.width,
        height: bRect.height,
        ready: true,
        animate,
      });
    },
    [value]
  );

  useLayoutEffect(() => {
    measure(hasMeasuredRef.current);
    hasMeasuredRef.current = true;
  }, [measure, labelsKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(el);
    let cancelled = false;
    document.fonts?.ready
      .then(() => {
        if (!cancelled) measure(false);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [measure]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] max-w-full overflow-x-auto ds-no-scrollbar',
        size === 'sm'
          ? 'p-1 bg-[var(--color-surface-nested)]'
          : 'p-1.5 bg-[var(--color-surface-card)] shadow-sm',
        className
      )}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute rounded-full ds-active-glass pointer-events-none',
            indicator.animate && 'ds-sliding-pill'
          )}
          style={{
            left: 0,
            right: 'auto',
            top: 0,
            width: indicator.width,
            height: indicator.height,
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
          }}
        />
      )}

      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            ref={(node) => {
              btnRefs.current[item.id] = node;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative z-10 rounded-full font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-200 active:scale-[0.97] ds-focus-ring',
              size === 'sm'
                ? 'h-7 px-3 text-xs leading-[18px]'
                : 'h-8 px-3.5 text-xs leading-[18px]',
              active
                ? 'text-[var(--color-text-primary)] font-semibold'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
              buttonClassName
            )}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
