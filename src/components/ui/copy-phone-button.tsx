import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CountryFlag } from '@/components/ui/country-flag';
import { cn } from '@/lib/cn';
import { formatFullPhone, formatFullPlate } from '@/lib/formatters';

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
  }
}

interface PhoneCopyTriggerProps {
  countryDigit: string;
  phoneDigits: string;
  size?: 'table' | 'compact' | 'hero';
  className?: string;
}

export function PhoneCopyTrigger({
  countryDigit,
  phoneDigits,
  size = 'table',
  className,
}: PhoneCopyTriggerProps) {
  const [copied, setCopied] = useState(false);
  const formatted = formatFullPhone(countryDigit, phoneDigits);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    await writeClipboard(formatted);
    setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Скопировать номер ${formatted}`}
      title={copied ? 'Скопировано' : `Нажмите, чтобы скопировать ${formatted}`}
      className={cn(
        'group inline-flex w-fit self-start items-center gap-2 min-w-0 max-w-full rounded-[6px] text-left cursor-pointer',
        'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]',
        size === 'hero'
          ? 'py-0.5 px-1.5 -ml-1.5 hover:bg-[var(--bg-hover)]'
          : 'py-0.5 px-1 -ml-1 hover:bg-[var(--bg-hover)]',
        className,
      )}
    >
      <CountryFlag digit={countryDigit} className={size === 'hero' ? 'h-5 w-7' : 'h-3.5 w-5'} />
      <span
        className={cn(
          'font-mono font-semibold tabular-nums truncate',
          size === 'hero'
            ? 'text-xl min-[375px]:text-2xl sm:text-[26px] leading-tight tracking-tight text-[var(--text-primary)]'
            : size === 'compact'
              ? 'text-xs text-[var(--text-primary)]'
              : 'text-xs sm:text-sm text-[var(--text-primary)]',
        )}
      >
        {formatted}
      </span>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center transition-colors',
          copied
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]',
        )}
      >
        {copied ? (
          <Check className={size === 'hero' ? 'h-4.5 w-4.5' : 'h-3.5 w-3.5'} />
        ) : (
          <Copy className={size === 'hero' ? 'h-4.5 w-4.5' : 'h-3.5 w-3.5'} />
        )}
      </span>
    </button>
  );
}

interface PlateCopyTriggerProps {
  countryDigit: string;
  plateDigits: string;
  className?: string;
}

export function PlateCopyTrigger({ countryDigit, plateDigits, className }: PlateCopyTriggerProps) {
  const [copied, setCopied] = useState(false);
  const formatted = formatFullPlate(countryDigit, plateDigits);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    await writeClipboard(formatted);
    setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Скопировать госномер ${formatted}`}
      title={copied ? 'Скопировано' : `Нажмите, чтобы скопировать ${formatted}`}
      className={cn(
        'group inline-flex w-fit items-center gap-1.5 min-w-0 max-w-full rounded-[5px] py-0.5 px-1 -ml-1 text-left cursor-pointer',
        'hover:bg-[var(--bg-hover)] transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]',
        className,
      )}
    >
      <CountryFlag digit={countryDigit} className="h-3.5 w-5" />
      <span className="font-mono text-xs tabular-nums truncate text-[var(--text-secondary)]">
        {formatted}
      </span>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center transition-colors',
          copied
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]',
        )}
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      </span>
    </button>
  );
}
