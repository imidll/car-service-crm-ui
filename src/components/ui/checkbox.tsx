import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { Check } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn, mergeBaseClass } from '@/lib/cn';

interface CheckboxProps extends ComponentPropsWithoutRef<typeof BaseCheckbox.Root> {
  label: string;
  description?: string;
}

export function Checkbox({ label, description, className, id, ...props }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex gap-2.5 cursor-pointer select-none group',
        description ? 'items-start' : 'items-center',
        'rounded-[8px] py-1.5 px-2 -mx-2 hover:bg-[var(--bg-hover)] transition-colors',
      )}
    >
      <span className="flex h-5 items-center shrink-0">
        <BaseCheckbox.Root
          id={id}
          className={mergeBaseClass(
            cn(
              'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[5px]',
              'border border-[var(--border-strong)] bg-[var(--bg-surface)]',
              'transition-[background-color,border-color] duration-150 ease-[var(--ease-framer)]',
              'data-[checked]:bg-[var(--accent-primary)] data-[checked]:border-[var(--accent-primary)] data-[checked]:text-white',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]',
            ),
            className,
          )}
          {...props}
        >
          <BaseCheckbox.Indicator className="flex items-center justify-center text-current">
            <Check className="h-3 w-3 stroke-[2.75]" />
          </BaseCheckbox.Indicator>
        </BaseCheckbox.Root>
      </span>
      <span className="flex flex-col justify-center">
        <span className="text-sm font-medium text-[var(--text-primary)] leading-none translate-y-[0.5px]">
          {label}
        </span>
        {description ? (
          <span className="mt-1 text-xs text-[var(--text-muted)] leading-4">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
