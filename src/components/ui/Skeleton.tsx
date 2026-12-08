import React from 'react';
import { cn } from '../../utils/cn';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, ...props }) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'ds-skeleton rounded-md bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)]',
        className
      )}
      {...props}
    />
  );
};

export const ViewSkeleton: React.FC = () => {
  return (
    <div className="space-y-6" aria-label="در حال بارگذاری محتوا">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-32 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="aspect-square rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-96 xl:col-span-4 rounded-lg" />
      </div>
    </div>
  );
};
