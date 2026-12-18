import { createRootRoute, Outlet } from '@tanstack/react-router';
import { Moon, Plus, Sun, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClientWorkspaceModal } from '@/features/clients/client-modal';
import { useUiStore } from '@/stores/ui-store';

function RootLayout() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const openCreateModal = useUiStore((s) => s.openCreateModal);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 h-14 md:h-13 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-xs">
        <div className="h-full w-full max-w-[1440px] mx-auto px-3 min-[375px]:px-4 md:px-6 xl:px-10 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
            <span className="inline-flex h-7 w-7 md:h-6.5 md:w-6.5 items-center justify-center rounded-[6px] bg-[var(--accent-primary)] text-[var(--accent-foreground)]">
              <Wrench className="h-3.5 w-3.5" />
            </span>
            <span className="font-[var(--font-display)] text-sm font-semibold tracking-tight">
              СТО Клиенты
            </span>
          </div>

          <div className="flex items-center gap-1.5 min-[375px]:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              className="inline-flex h-9 w-9 md:h-8 md:w-8 items-center justify-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
            <Button
              variant="accent"
              size="sm"
              className="px-2.5 min-[375px]:px-3"
              onClick={openCreateModal}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="min-[375px]:hidden">Добавить</span>
              <span className="hidden min-[375px]:inline">Добавить клиента</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 min-[375px]:px-4 md:px-6 xl:px-10 py-3 sm:py-4">
        <Outlet />
      </main>

      <ClientWorkspaceModal />
    </div>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
});
