import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SelectOption<T extends string = string> {
  label: string;
  value: T;
}

interface SelectFieldProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function Select<T extends string>({
  value,
  onValueChange,
  options,
  placeholder = 'Select option',
  ariaLabel,
  className,
}: SelectFieldProps<T>) {
  const selectedLabel = options.find((item) => item.value === value)?.label ?? placeholder;

  return (
    <BaseSelect.Root
      modal={false}
      value={value}
      onValueChange={(nextValue) => {
        if (nextValue !== null) {
          onValueChange(nextValue as T);
        }
      }}
    >
      <BaseSelect.Trigger
        aria-label={ariaLabel}
        className={cn(
          'flex h-9 w-full items-center justify-between gap-2 rounded-[8px] px-3 text-sm shadow-[var(--shadow-control)]',
          'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]',
          'hover:border-[var(--border-strong)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-framer)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/25 focus-visible:border-[var(--accent-primary)]',
          'cursor-pointer whitespace-nowrap',
          className,
        )}
      >
        <BaseSelect.Value className="truncate">{selectedLabel}</BaseSelect.Value>
        <BaseSelect.Icon className="text-[var(--text-muted)] shrink-0">
          <ChevronDown className="h-4 w-4" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>

      <BaseSelect.Portal>
        <BaseSelect.Positioner
          sideOffset={6}
          align="start"
          alignItemWithTrigger={false}
          className="z-50"
        >
          <BaseSelect.Popup
            className={cn(
              'min-w-[var(--anchor-width)] rounded-[10px] bg-[var(--bg-surface)] p-1',
              'shadow-[var(--shadow-popover)] border border-[var(--border-hairline)]',
              'transition-[opacity,transform] duration-150 ease-[var(--ease-framer)]',
              'data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.98]',
              'data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.98]',
            )}
          >
            <BaseSelect.List className="flex flex-col gap-0.5">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-[7px] px-2.5 py-1.5 text-xs font-normal cursor-pointer select-none',
                    'text-[var(--text-primary)] outline-none',
                    'data-[highlighted]:bg-[var(--bg-hover)]',
                  )}
                >
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="text-[var(--accent-primary)]">
                    <Check className="h-3.5 w-3.5" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
