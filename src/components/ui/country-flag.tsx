import { cn } from '@/lib/cn';
import { getCountrySpec } from '@/lib/formatters';

interface CountryFlagProps {
  digit: string;
  className?: string;
}

export function CountryFlag({ digit, className }: CountryFlagProps) {
  const spec = getCountrySpec(digit);

  return (
    <span
      role="img"
      aria-label={spec.label}
      title={`${spec.code} · ${spec.label}`}
      className={cn(
        'inline-flex h-3.5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-[var(--border-hairline)]',
        className,
      )}
    >
      {spec.digit === '7' ? (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="4.67" y="0" fill="#FFFFFF" />
          <rect width="20" height="4.67" y="4.67" fill="#0039A6" />
          <rect width="20" height="4.67" y="9.33" fill="#D52B1E" />
        </svg>
      ) : spec.digit === '1' ? (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="14" fill="#B22234" />
          <rect width="20" height="2" y="2" fill="#FFFFFF" />
          <rect width="20" height="2" y="6" fill="#FFFFFF" />
          <rect width="20" height="2" y="10" fill="#FFFFFF" />
          <rect width="9" height="8" fill="#3C3B6E" />
        </svg>
      ) : spec.digit === '3' ? (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="9.33" y="0" fill="#D22730" />
          <rect width="20" height="4.67" y="9.33" fill="#009739" />
        </svg>
      ) : spec.digit === '4' ? (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="4.67" y="0" fill="#111827" />
          <rect width="20" height="4.67" y="4.67" fill="#DD0000" />
          <rect width="20" height="4.67" y="9.33" fill="#FFCE00" />
        </svg>
      ) : spec.digit === '8' ? (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="14" fill="#FFFFFF" />
          <circle cx="10" cy="7" r="4" fill="#BC002D" />
        </svg>
      ) : spec.digit === '9' ? (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="14" fill="#E30A17" />
          <circle cx="8.5" cy="7" r="3.4" fill="#FFFFFF" />
          <circle cx="9.6" cy="7" r="2.7" fill="#E30A17" />
        </svg>
      ) : (
        <svg viewBox="0 0 20 14" className="h-full w-full" aria-hidden="true">
          <rect width="20" height="14" fill="#0F47AF" />
          <circle cx="10" cy="7" r="3.5" fill="#FBBF24" />
        </svg>
      )}
    </span>
  );
}
