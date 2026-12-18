import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentPropsWithoutRef } from 'react';
import { cn, mergeBaseClass } from '@/lib/cn';

type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ComponentPropsWithoutRef<typeof BaseButton> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-primary)] text-[var(--accent-foreground)] hover:bg-[var(--accent-primary-hover)] border border-transparent',
  accent:
    'bg-[var(--accent-primary)] text-[var(--accent-foreground)] hover:bg-[var(--accent-primary-hover)] border border-transparent',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] shadow-[var(--shadow-control)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent',
  danger:
    'bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:hover:bg-red-500 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 md:h-8 px-3 text-xs rounded-[7px] gap-1.5',
  md: 'h-9 px-4 text-sm rounded-[8px] gap-2',
  lg: 'h-10 px-5 text-sm rounded-[9px] gap-2',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      type={type}
      className={mergeBaseClass(
        cn(
          'inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 select-none cursor-pointer',
          'transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-framer)]',
          'active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]',
          variantClasses[variant],
          sizeClasses[size],
        ),
        className,
      )}
      {...props}
    />
  );
}
