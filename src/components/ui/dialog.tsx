import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const DialogRoot = BaseDialog.Root;

export function DialogContent({
  children,
  title,
  description,
  headerContent,
  footer,
  className,
}: {
  children: ReactNode;
  title: string;
  description?: string;
  headerContent?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        className={cn(
          'fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[1.5px]',
          'transition-opacity duration-200 ease-[var(--ease-framer)]',
          'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
        )}
      />
      <BaseDialog.Popup
        className={cn(
          'fixed inset-y-0 right-0 z-50 w-[min(100vw,560px)] md:w-[min(100vw,600px)] h-full outline-none focus:outline-none',
          'flex flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]',
          'border-l border-[var(--border-hairline)] shadow-[var(--shadow-modal)]',
          'transition-[transform,opacity] duration-200 ease-[var(--ease-framer)]',
          'data-[starting-style]:translate-x-full data-[starting-style]:opacity-90',
          'data-[ending-style]:translate-x-full data-[ending-style]:opacity-90',
          className,
        )}
      >
        <div className="px-3.5 min-[375px]:px-5 pt-3.5 sm:pt-4 pb-2 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          {headerContent ? (
            <div className="min-w-0 flex-1">
              <BaseDialog.Title className="sr-only">{title}</BaseDialog.Title>
              {description ? (
                <BaseDialog.Description className="sr-only">{description}</BaseDialog.Description>
              ) : null}
              {headerContent}
            </div>
          ) : (
            <div className="min-w-0">
              <BaseDialog.Title className="text-base font-semibold tracking-tight text-[var(--text-primary)] truncate">
                {title}
              </BaseDialog.Title>
              {description ? (
                <BaseDialog.Description className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
                  {description}
                </BaseDialog.Description>
              ) : null}
            </div>
          )}
          <BaseDialog.Close
            aria-label="Закрыть окно"
            className="inline-flex h-9 w-9 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-[8px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </BaseDialog.Close>
        </div>

        <div className="flex-1 min-h-0 px-3.5 min-[375px]:px-5 py-3 scroll-stable">{children}</div>

        {footer ? (
          <div className="px-3.5 min-[375px]:px-5 py-3 sm:py-3.5 shrink-0 bg-[var(--bg-subtle)]/55 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
            {footer}
          </div>
        ) : null}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}
