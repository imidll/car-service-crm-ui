import { Input as BaseInput } from '@base-ui/react/input';
import type { ComponentPropsWithRef } from 'react';
import { cn, mergeBaseClass } from '@/lib/cn';

interface InputProps extends ComponentPropsWithRef<typeof BaseInput> {
  hasError?: boolean;
}

export function Input({ className, hasError = false, ...props }: InputProps) {
  return (
    <BaseInput
      className={mergeBaseClass(
        cn(
          'w-full h-9 px-3 text-sm rounded-[8px] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-control)]',
          'placeholder:text-[var(--text-muted)]',
          'border transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-framer)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/25 focus-visible:border-[var(--accent-primary)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          hasError
            ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20'
            : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]',
        ),
        className,
      )}
      {...props}
    />
  );
}
