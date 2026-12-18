import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/lib/cn';

interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  hasError?: boolean;
  plain?: boolean;
}

export function stripNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ');
}

export function Textarea({
  className,
  hasError = false,
  plain = false,
  onChange,
  onKeyDown,
  ...props
}: TextareaProps) {
  return (
    <textarea
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
        }
        onKeyDown?.(e);
      }}
      onChange={(e) => {
        if (/[\r\n]/.test(e.target.value)) {
          e.target.value = stripNewlines(e.target.value);
        }
        onChange?.(e);
      }}
      className={cn(
        'w-full text-[var(--text-primary)]',
        'placeholder:text-[var(--text-muted)] resize-none leading-5',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        plain
          ? 'block align-top border-0 bg-transparent p-0 m-0 rounded-none focus:outline-none focus-visible:outline-none'
          : cn(
              'h-[84px] text-sm px-3 py-2 rounded-[8px] bg-[var(--bg-surface)] border overflow-y-auto transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-framer)]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/20 focus-visible:border-[var(--accent-primary)]',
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
