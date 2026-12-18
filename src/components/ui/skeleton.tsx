import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative block overflow-hidden rounded-[6px] bg-[var(--bg-skeleton)] skeleton-shimmer',
        className,
      )}
    />
  );
}
