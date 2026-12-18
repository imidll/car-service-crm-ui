import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import type { ClipboardEventHandler, FocusEventHandler } from 'react';
import { CountryFlag } from '@/components/ui/country-flag';
import { cn } from '@/lib/cn';
import { COUNTRY_SPECS_LIST } from '@/lib/formatters';

interface CountryNumberInputProps {
  id?: string;
  countryDigit: string;
  onCountryChange: (digit: string) => void;
  formattedValue: string;
  onValueChange: (rawValue: string) => void;
  onPaste?: ClipboardEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  placeholder?: string;
  ariaLabel: string;
  countryAriaLabel: string;
  prefixPlus?: boolean;
  hasError?: boolean;
  compact?: boolean;
}

export function CountryNumberInput({
  id,
  countryDigit,
  onCountryChange,
  formattedValue,
  onValueChange,
  onPaste,
  onFocus,
  onBlur,
  placeholder,
  ariaLabel,
  countryAriaLabel,
  prefixPlus = false,
  hasError = false,
  compact = false,
}: CountryNumberInputProps) {
  return (
    <div
      className={cn(
        'flex h-9 w-full items-center rounded-[8px] bg-[var(--bg-surface)] border overflow-hidden',
        'transition-[border-color,box-shadow] duration-150 ease-[var(--ease-framer)]',
        'focus-within:ring-2 focus-within:ring-[var(--accent-primary)]/25 focus-within:border-[var(--accent-primary)]',
        hasError
          ? 'border-red-500 focus-within:border-red-500 focus-within:ring-red-500/20'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]',
      )}
    >
      <BaseSelect.Root
        modal={false}
        value={countryDigit || '7'}
        onValueChange={(nextValue) => {
          if (nextValue !== null) {
            onCountryChange(nextValue);
          }
        }}
      >
        <BaseSelect.Trigger
          aria-label={countryAriaLabel}
          className={cn(
            'h-full flex items-center shrink-0 cursor-pointer select-none',
            compact ? 'px-1.5 gap-1' : 'px-2.5 gap-1.5',
            'border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 hover:bg-[var(--bg-hover)]',
            'text-xs font-mono font-medium text-[var(--text-primary)]',
            'focus-visible:outline-none',
          )}
        >
          <CountryFlag digit={countryDigit || '7'} />
          <span className="tabular-nums">
            {prefixPlus ? `+${countryDigit || '7'}` : countryDigit || '7'}
          </span>
          <BaseSelect.Icon className="text-[var(--text-muted)]">
            <ChevronDown className="h-3.5 w-3.5" />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>

        <BaseSelect.Portal>
          <BaseSelect.Positioner
            sideOffset={6}
            align="start"
            alignItemWithTrigger={false}
            className="z-[60]"
          >
            <BaseSelect.Popup
              className={cn(
                'w-[240px] max-h-60 overflow-y-auto rounded-[10px] bg-[var(--bg-surface)] p-1',
                'shadow-[var(--shadow-popover)] border border-[var(--border-hairline)]',
                'transition-[opacity,transform] duration-150 ease-[var(--ease-framer)]',
                'data-[starting-style]:opacity-0 data-[starting-style]:scale-[0.98]',
                'data-[ending-style]:opacity-0 data-[ending-style]:scale-[0.98]',
              )}
            >
              <BaseSelect.List className="flex flex-col gap-0.5">
                {COUNTRY_SPECS_LIST.map((spec) => (
                  <BaseSelect.Item
                    key={spec.digit}
                    value={spec.digit}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-[7px] px-2.5 py-1.5 text-xs cursor-pointer select-none',
                      'text-[var(--text-primary)] outline-none',
                      'data-[highlighted]:bg-[var(--bg-hover)]',
                      'data-[selected]:font-medium',
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CountryFlag digit={spec.digit} />
                      <span className="font-mono tabular-nums shrink-0">
                        {prefixPlus ? `+${spec.digit}` : spec.digit}
                      </span>
                      <span className="truncate text-[var(--text-secondary)]">{spec.label}</span>
                    </span>
                    <BaseSelect.ItemIndicator className="text-[var(--accent-primary)] shrink-0">
                      <Check className="h-3.5 w-3.5" />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>

      <input
        id={id}
        aria-label={ariaLabel}
        inputMode="tel"
        placeholder={placeholder}
        value={formattedValue}
        onChange={(e) => onValueChange(e.target.value)}
        onPaste={onPaste}
        onFocus={onFocus}
        onBlur={onBlur}
        className={cn(
          'h-full flex-1 min-w-0 bg-transparent font-mono tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none',
          compact ? 'px-1.5 text-[13px]' : 'px-2 min-[375px]:px-3 text-xs min-[375px]:text-sm',
        )}
      />
    </div>
  );
}
