import { createFileRoute } from '@tanstack/react-router';
import { BookOpen, ChevronDown, ChevronUp, Pencil, Plus, Rows3, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PhoneCopyTrigger, PlateCopyTrigger } from '@/components/ui/copy-phone-button';
import { Input } from '@/components/ui/input';
import { RecordPager } from '@/components/ui/record-pager';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { filterAndSortClients, useClientsQuery } from '@/features/clients/api';
import {
  getClientPhones,
  getClientVehicles,
  getPrimaryPhone,
  getVisitHeading,
} from '@/features/clients/schema';
import { cn } from '@/lib/cn';
import { type SortColumn, type SortDirection, useUiStore } from '@/stores/ui-store';

export const Route = createFileRoute('/')({
  component: ClientsDirectoryPage,
});

const PAGE_SIZE_OPTIONS = [
  { label: '5 / стр.', value: '5' },
  { label: '10 / стр.', value: '10' },
  { label: '20 / стр.', value: '20' },
  { label: '50 / стр.', value: '50' },
] as const;

function formatShortDate(isoDate?: string): string {
  if (!isoDate) return '';
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

function SortableHeader({
  label,
  column,
  activeColumn,
  direction,
  onToggle,
}: {
  label: string;
  column: SortColumn;
  activeColumn: SortColumn | null;
  direction: SortDirection | null;
  onToggle: (column: SortColumn) => void;
}) {
  const isSorted = activeColumn === column && direction !== null;

  return (
    <button
      type="button"
      onClick={() => onToggle(column)}
      className={cn(
        'inline-flex items-center gap-1 font-medium text-xs transition-colors cursor-pointer select-none whitespace-nowrap',
        isSorted
          ? 'text-[var(--text-primary)]'
          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
      )}
    >
      <span>{label}</span>
      <span className="inline-flex h-3.5 w-3.5 items-center justify-center shrink-0">
        {isSorted && direction === 'asc' ? (
          <ChevronUp className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
        ) : isSorted && direction === 'desc' ? (
          <ChevronDown className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
        ) : null}
      </span>
    </button>
  );
}

function TableSkeletonRows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, idx) => `skel-row-${count}-${idx}`).map((key) => (
    <tr key={key} className="h-[64px]">
      <td className="px-4 align-middle">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </td>
      <td className="px-3 align-middle">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-48" />
        </div>
      </td>
      <td className="hidden md:table-cell px-3 align-middle">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </td>
      <td className="px-4 align-middle text-right">
        <Skeleton className="ml-auto h-8 w-8 rounded-[7px]" />
      </td>
    </tr>
  ));
}

function ClientsDirectoryPage() {
  const { data: clients = [], isLoading } = useClientsQuery();

  const tableMode = useUiStore((s) => s.tableMode);
  const setTableMode = useUiStore((s) => s.setTableMode);
  const page = useUiStore((s) => s.page);
  const setPage = useUiStore((s) => s.setPage);
  const pageSize = useUiStore((s) => s.pageSize);
  const setPageSize = useUiStore((s) => s.setPageSize);
  const loadedCount = useUiStore((s) => s.loadedCount);
  const loadMoreRows = useUiStore((s) => s.loadMoreRows);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const onlyWithCar = useUiStore((s) => s.onlyWithCar);
  const setOnlyWithCar = useUiStore((s) => s.setOnlyWithCar);
  const sortBy = useUiStore((s) => s.sortBy);
  const sortDir = useUiStore((s) => s.sortDir);
  const toggleSort = useUiStore((s) => s.toggleSort);
  const openCreateModal = useUiStore((s) => s.openCreateModal);
  const openClientModal = useUiStore((s) => s.openClientModal);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadTimerRef = useRef<number | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const sorted = filterAndSortClients(clients, {
    searchQuery,
    onlyWithCar,
    sortBy,
    sortDir,
  });

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleRows =
    tableMode === 'paginated'
      ? sorted.slice((safePage - 1) * pageSize, safePage * pageSize)
      : sorted.slice(0, loadedCount);

  const remainingCount = Math.max(0, totalItems - visibleRows.length);
  const emptyFillerCount =
    tableMode === 'paginated' && visibleRows.length > 0
      ? Math.max(0, pageSize - visibleRows.length)
      : 0;

  useEffect(() => {
    if (tableMode !== 'load_more' || remainingCount <= 0) {
      setIsLoadingMore(false);
      return;
    }
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && loadTimerRef.current === null) {
          setIsLoadingMore(true);
          loadTimerRef.current = window.setTimeout(() => {
            loadTimerRef.current = null;
            loadMoreRows(8);
            setIsLoadingMore(false);
          }, 260);
        }
      },
      { root: null, rootMargin: '120px', threshold: 0 },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
        loadTimerRef.current = null;
      }
    };
  }, [tableMode, remainingCount, loadMoreRows]);

  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex =
    tableMode === 'paginated'
      ? Math.min(safePage * pageSize, totalItems)
      : Math.min(loadedCount, totalItems);

  const toggleTableMode = () => {
    setTableMode(tableMode === 'paginated' ? 'load_more' : 'paginated');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Search + compact controls toolbar (stacks on mobile, 2-zone row on 768px+) */}
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-3">
        <div className="relative w-full md:flex-1 md:max-w-xl">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            aria-label="Поиск клиента"
            placeholder="Поиск по имени, номеру, авто или заметке..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 pl-9 pr-9 text-sm"
          />
          <button
            type="button"
            aria-label="Очистить поиск"
            onClick={() => setSearchQuery('')}
            className={cn(
              'absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-opacity',
              searchQuery ? 'opacity-100' : 'opacity-0 pointer-events-none',
            )}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3 flex-wrap shrink-0">
          <div className="min-h-9 md:min-h-0 flex items-center pl-0.5 md:pl-0">
            <Checkbox
              id="filter-only-car"
              label="С автомобилем"
              checked={onlyWithCar}
              onCheckedChange={(checked) => setOnlyWithCar(Boolean(checked))}
            />
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
              Записей: {totalItems}
            </span>
            <button
              type="button"
              onClick={toggleTableMode}
              aria-pressed={tableMode === 'load_more'}
              aria-label={
                tableMode === 'paginated'
                  ? 'Режим таблицы: страницы (переключить на ленту)'
                  : 'Режим таблицы: лента (переключить на страницы)'
              }
              title={tableMode === 'paginated' ? 'Режим: страницы' : 'Режим: лента'}
              className={cn(
                'inline-flex h-9 w-9 md:h-8 md:w-8 items-center justify-center rounded-[7px] border shadow-[var(--shadow-control)] transition-colors cursor-pointer shrink-0',
                tableMode === 'load_more'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)] border-transparent'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]',
              )}
            >
              {tableMode === 'paginated' ? (
                <BookOpen className="h-4 w-4" />
              ) : (
                <Rows3 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      <section className="relative rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] overflow-hidden">
        {/* Mobile & narrow-viewport sort strip (< 768px) */}
        <div className="md:hidden bg-[var(--bg-subtle)]/75 px-3 py-2 border-b border-[var(--border-hairline)]/55 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <SortableHeader
              label="Телефон"
              column="phone"
              activeColumn={sortBy}
              direction={sortDir}
              onToggle={toggleSort}
            />
            <SortableHeader
              label="Клиент и визит"
              column="name"
              activeColumn={sortBy}
              direction={sortDir}
              onToggle={toggleSort}
            />
            <SortableHeader
              label="Автомобиль"
              column="car"
              activeColumn={sortBy}
              direction={sortDir}
              onToggle={toggleSort}
            />
          </div>
        </div>

        {/* Mobile scannable list (< 768px): keeps phone numbers un-clipped even at 320px */}
        <div className="md:hidden divide-y divide-[var(--border-hairline)]/45">
          {isLoading
            ? Array.from(
                { length: tableMode === 'paginated' ? pageSize : 6 },
                (_, idx) => `mob-skel-${tableMode}-${pageSize}-${idx}`,
              ).map((skelKey) => (
                <div key={skelKey} className="px-3 py-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-8 w-8 rounded-[7px]" />
                  </div>
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-52" />
                </div>
              ))
            : visibleRows.length > 0
              ? visibleRows.map((client) => {
                  const latestVisit = client.visits[0];
                  const latestHeading = latestVisit ? getVisitHeading(latestVisit) : '—';
                  const latestDate = formatShortDate(latestVisit?.date);
                  const phones = getClientPhones(client);
                  const primaryPhone = getPrimaryPhone(client);
                  const extraPhonesCount = Math.max(0, phones.length - 1);
                  const vehicles = getClientVehicles(client);
                  const firstVehicle = vehicles[0];
                  const extraVehiclesCount = Math.max(0, vehicles.length - 1);

                  return (
                    <div
                      key={`mob-${client.id}`}
                      className="w-full px-3 py-3 flex flex-col gap-1.5 hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                          <PhoneCopyTrigger
                            size="table"
                            countryDigit={primaryPhone.country}
                            phoneDigits={primaryPhone.digits}
                          />
                          {extraPhonesCount > 0 ? (
                            <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                              +{extraPhonesCount}
                            </span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => openClientModal(client.id, 'edit')}
                          aria-label={`Редактировать ${client.name}`}
                          title="Редактировать"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[7px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-active)] transition-colors cursor-pointer shrink-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openClientModal(client.id, 'view')}
                        className="w-full text-left flex flex-col gap-1 min-w-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/25 rounded-[6px]"
                      >
                        <span className="text-sm font-medium text-[var(--text-primary)] break-words [overflow-wrap:anywhere]">
                          {client.name}
                        </span>

                        {firstVehicle?.carBrand ? (
                          <span className="text-xs text-[var(--text-secondary)] truncate">
                            {firstVehicle.carBrand}
                            {extraVehiclesCount > 0 ? ` +${extraVehiclesCount}` : ''}
                          </span>
                        ) : null}

                        <span className="text-xs text-[var(--text-secondary)] truncate">
                          {latestHeading}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          Визитов: {client.visits.length}
                          {latestDate ? ` · посл. ${latestDate}` : ''}
                        </span>
                      </button>

                      {firstVehicle?.plateDigits ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <PlateCopyTrigger
                            countryDigit={firstVehicle.plateCountry ?? '7'}
                            plateDigits={firstVehicle.plateDigits}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })
              : null}
        </div>

        {/* Tablet / Desktop multi-column table (>= 768px) */}
        <div className="hidden md:block overflow-x-hidden">
          <table className="w-full table-fixed text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)]/75 backdrop-blur-xs">
              <tr className="h-10">
                <th className="w-[29%] lg:w-[26%] px-3 lg:px-4">
                  <SortableHeader
                    label="Телефон"
                    column="phone"
                    activeColumn={sortBy}
                    direction={sortDir}
                    onToggle={toggleSort}
                  />
                </th>
                <th className="w-[34%] lg:w-[37%] px-3">
                  <SortableHeader
                    label="Клиент и визит"
                    column="name"
                    activeColumn={sortBy}
                    direction={sortDir}
                    onToggle={toggleSort}
                  />
                </th>
                <th className="w-[28%] px-3">
                  <SortableHeader
                    label="Автомобиль"
                    column="car"
                    activeColumn={sortBy}
                    direction={sortDir}
                    onToggle={toggleSort}
                  />
                </th>
                <th className="w-[64px] lg:w-[72px] px-3 lg:px-4 text-right text-xs font-medium text-[var(--text-muted)]">
                  Правка
                </th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {isLoading ? (
                <TableSkeletonRows count={tableMode === 'paginated' ? pageSize : 8} />
              ) : (
                <>
                  {visibleRows.map((client) => {
                    const latestVisit = client.visits[0];
                    const latestHeading = latestVisit ? getVisitHeading(latestVisit) : '—';
                    const latestDate = formatShortDate(latestVisit?.date);
                    const phones = getClientPhones(client);
                    const primaryPhone = getPrimaryPhone(client);
                    const extraPhonesCount = Math.max(0, phones.length - 1);
                    const vehicles = getClientVehicles(client);
                    const firstVehicle = vehicles[0];
                    const extraVehiclesCount = Math.max(0, vehicles.length - 1);

                    return (
                      <tr
                        key={client.id}
                        onClick={() => openClientModal(client.id, 'view')}
                        className="h-[64px] border-t border-[var(--border-hairline)]/45 first:border-t-0 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <td className="px-3 lg:px-4 align-middle">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-1 min-w-0">
                              <PhoneCopyTrigger
                                size="table"
                                countryDigit={primaryPhone.country}
                                phoneDigits={primaryPhone.digits}
                              />
                              {extraPhonesCount > 0 ? (
                                <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                                  +{extraPhonesCount}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                              Визитов: {client.visits.length}
                              {latestDate ? ` · посл. ${latestDate}` : ''}
                            </div>
                          </div>
                        </td>

                        <td className="px-3 align-middle">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="font-medium text-[var(--text-primary)] truncate">
                              {client.name}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate">
                              {latestHeading}
                            </div>
                          </div>
                        </td>

                        <td className="px-3 align-middle">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[var(--text-primary)] truncate">
                                {firstVehicle?.carBrand || '—'}
                              </span>
                              {extraVehiclesCount > 0 ? (
                                <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                                  +{extraVehiclesCount}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-xs text-[var(--text-muted)] truncate">
                              {firstVehicle?.plateDigits ? (
                                <PlateCopyTrigger
                                  countryDigit={firstVehicle.plateCountry ?? '7'}
                                  plateDigits={firstVehicle.plateDigits}
                                />
                              ) : (
                                '—'
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-3 lg:px-4 align-middle text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openClientModal(client.id, 'edit');
                            }}
                            aria-label={`Редактировать ${client.name}`}
                            title="Редактировать"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-active)] transition-colors cursor-pointer shrink-0"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {Array.from(
                    { length: emptyFillerCount },
                    (_, n) => `filler-${pageSize}-${n}`,
                  ).map((slotKey) => (
                    <tr key={slotKey} className="h-[64px]">
                      <td colSpan={4} />
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && tableMode === 'load_more' && remainingCount > 0 ? (
          <div
            ref={sentinelRef}
            role="status"
            aria-label="Подгрузка следующих записей"
            className="px-3 sm:px-4 py-4 border-t border-[var(--border-hairline)]/45"
          >
            <div className="flex flex-col justify-center gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-[29%_34%_1fr_auto] items-center gap-3">
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <div className="hidden sm:flex flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-44" />
                </div>
                <div className="hidden md:flex flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="hidden sm:block h-7 w-7 rounded-[6px]" />
              </div>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <Skeleton className="h-3.5 w-36 sm:w-44" />
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {isLoadingMore
                    ? 'Подгрузка клиентов...'
                    : `Прокрутите ниже · ещё ${remainingCount}`}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {!isLoading && visibleRows.length === 0 ? (
          <div className="min-h-[260px] md:min-h-[320px] flex flex-col items-center justify-center p-6 text-center bg-[var(--bg-surface)]">
            <p className="text-sm font-medium text-[var(--text-primary)]">Клиенты не найдены</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Измените поиск или добавьте нового клиента.
            </p>
            <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
              {searchQuery || onlyWithCar ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setOnlyWithCar(false);
                  }}
                >
                  Сбросить
                </Button>
              ) : null}
              <Button variant="accent" size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Добавить
              </Button>
            </div>
          </div>
        ) : null}

        <div className="min-h-[53px] px-3 sm:px-4 py-2.5 sm:py-2 bg-[var(--bg-subtle)]/45 border-t border-[var(--border-hairline)]/45 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          {tableMode === 'paginated' ? (
            <>
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <span className="text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                  {startIndex}–{endIndex} из {totalItems}
                </span>
                <div className="w-[96px] sm:w-[100px] shrink-0">
                  <Select
                    ariaLabel="Количество строк на странице"
                    value={String(pageSize)}
                    options={PAGE_SIZE_OPTIONS}
                    className="h-8 sm:h-7 text-xs"
                    onValueChange={(value) => setPageSize(Number(value))}
                  />
                </div>
              </div>

              <RecordPager
                current={safePage}
                total={totalPages}
                prefix="Стр."
                unitLabel="страница"
                onChange={setPage}
                className="ml-auto"
              />
            </>
          ) : (
            <>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                Показано {visibleRows.length} из {totalItems}
              </span>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {remainingCount > 0 ? `Осталось: ${remainingCount}` : 'Загружены все'}
              </span>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
