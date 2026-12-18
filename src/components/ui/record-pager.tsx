import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

interface RecordPagerProps {
  current: number;
  total: number;
  prefix?: string;
  unitLabel: string;
  onChange: (next: number) => void;
  className?: string;
}

export function RecordPager({
  current,
  total,
  prefix,
  unitLabel,
  onChange,
  className,
}: RecordPagerProps) {
  const safeTotal = Math.max(1, total);
  const safeCurrent = Math.min(Math.max(1, current), safeTotal);
  const [draft, setDraft] = useState(String(safeCurrent));

  useEffect(() => {
    setDraft(String(safeCurrent));
  }, [safeCurrent]);

  const commitDraft = () => {
    const parsed = Number.parseInt(draft.replace(/\D/g, ''), 10);
    if (Number.isNaN(parsed)) {
      setDraft(String(safeCurrent));
      return;
    }
    const clamped = Math.min(Math.max(1, parsed), safeTotal);
    setDraft(String(clamped));
    if (clamped !== safeCurrent) {
      onChange(clamped);
    }
  };

  const navBtnClass =
    'inline-flex h-8 w-7 sm:h-7 sm:w-7 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer shrink-0';

  return (
    <nav
      aria-label={`Навигация: ${unitLabel}`}
      className={cn('flex items-center gap-0.5 sm:gap-1 select-none min-w-0', className)}
    >
      <button
        type="button"
        aria-label={`Первая ${unitLabel}`}
        disabled={safeCurrent <= 1}
        onClick={() => onChange(1)}
        className={navBtnClass}
      >
        <ChevronsLeft className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        aria-label={`Предыдущая ${unitLabel}`}
        disabled={safeCurrent <= 1}
        onClick={() => onChange(safeCurrent - 1)}
        className={navBtnClass}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>

      <div className="flex items-center gap-1 sm:gap-1.5 px-0.5 sm:px-1 text-xs text-[var(--text-muted)] shrink-0">
        {prefix ? (
          <span className="hidden min-[400px]:inline whitespace-nowrap">{prefix}</span>
        ) : null}
        <input
          type="text"
          inputMode="numeric"
          aria-label={`Номер: ${unitLabel}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitDraft();
              e.currentTarget.blur();
            }
          }}
          className="h-8 sm:h-7 w-8 sm:w-10 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-control)] px-1 text-center font-mono text-xs font-medium text-[var(--text-primary)] tabular-nums focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        />
        <span className="whitespace-nowrap tabular-nums">из {safeTotal}</span>
      </div>

      <button
        type="button"
        aria-label={`Следующая ${unitLabel}`}
        disabled={safeCurrent >= safeTotal}
        onClick={() => onChange(safeCurrent + 1)}
        className={navBtnClass}
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        aria-label={`Последняя ${unitLabel}`}
        disabled={safeCurrent >= safeTotal}
        onClick={() => onChange(safeTotal)}
        className={navBtnClass}
      >
        <ChevronsRight className="h-3.5 w-3.5" />
      </button>
    </nav>
  );
}
