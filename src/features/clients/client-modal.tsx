import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  Car,
  Check,
  ChevronDown,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PhoneCopyTrigger, PlateCopyTrigger } from '@/components/ui/copy-phone-button';
import { CountryFlag } from '@/components/ui/country-flag';
import { CountryNumberInput } from '@/components/ui/country-number-input';
import { DialogContent, DialogRoot } from '@/components/ui/dialog';
import { FieldError, FieldLabel, FieldRoot } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RecordPager } from '@/components/ui/record-pager';
import { Skeleton } from '@/components/ui/skeleton';
import { stripNewlines, Textarea } from '@/components/ui/textarea';
import {
  filterAndSortClients,
  findDuplicateClient,
  useAddVisitMutation,
  useClientSnapshotsQuery,
  useClientsQuery,
  useCreateClientMutation,
  useDeleteClientMutation,
  useDeleteVisitMutation,
  useRestoreClientSnapshotMutation,
  useSaveClientSnapshotMutation,
  useSetPrimaryPhoneMutation,
  useUpdateClientMutation,
  useUpdateVisitMutation,
} from '@/features/clients/api';
import {
  type ClientFormInput,
  type ClientFormValues,
  type ClientRecord,
  clientFormSchema,
  getClientPhones,
  getClientVehicles,
  getPrimaryPhone,
  getVehicleVisits,
  getVisitFullText,
  getVisitHeading,
} from '@/features/clients/schema';
import { CAR_BRANDS } from '@/lib/car-brands';
import { cn } from '@/lib/cn';
import {
  extractDigits,
  formatFullPhone,
  formatFullPlate,
  formatPlateDigits,
  formatSubscriberPhone,
  getCountrySpec,
  normalizePhoneKey,
  toTelHref,
} from '@/lib/formatters';
import { useUiStore } from '@/stores/ui-store';

type FocusedField =
  { type: 'phone'; index: number } | { type: 'name' } | { type: 'car'; index: number } | null;

function createEmptyPhone(isPrimary = false) {
  return {
    id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    country: '7',
    digits: '',
    isPrimary,
  };
}

function createEmptyVehicle() {
  return {
    id: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    carBrand: '',
    plateCountry: '7',
    plateDigits: '',
  };
}

function getDefaultValues(client?: ClientRecord): ClientFormInput {
  if (!client) {
    return {
      name: '',
      phones: [createEmptyPhone(true)],
      includeVehicle: false,
      vehicles: [createEmptyVehicle()],
      includeExtra: false,
      discount: '',
      visitDetails: '',
    };
  }

  const existingPhones = getClientPhones(client);
  const existingVehicles = getClientVehicles(client);
  const hasVehicle = existingVehicles.length > 0;
  const hasExtra = client.discount !== undefined;

  return {
    name: client.name,
    phones:
      existingPhones.length > 0
        ? existingPhones.map((item) => ({
            id: item.id,
            country: item.country,
            digits: item.digits,
            isPrimary: Boolean(item.isPrimary),
          }))
        : [createEmptyPhone(true)],
    includeVehicle: hasVehicle,
    vehicles: hasVehicle
      ? existingVehicles.map((item) => ({
          id: item.id,
          carBrand: item.carBrand ?? '',
          plateCountry: item.plateCountry ?? '7',
          plateDigits: item.plateDigits ?? '',
        }))
      : [createEmptyVehicle()],
    includeExtra: hasExtra,
    discount: client.discount !== undefined ? String(client.discount) : '',
    visitDetails: '',
  };
}

function formatVisitDateTime(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

function ClientCardSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-1">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
      </div>
      <div className="flex flex-col gap-2 pt-2">
        <Skeleton className="h-9 w-full rounded-[8px]" />
        <Skeleton className="h-9 w-full rounded-[8px]" />
        <Skeleton className="h-9 w-full rounded-[8px]" />
      </div>
    </div>
  );
}

function syncTextareaHeight(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.max(el.scrollHeight, 20)}px`;
}

function VisitNoteForm({
  mode = 'edit',
  showLine = false,
  detailsValue,
  onDetailsChange,
  onCancel,
  onCollapseCancel,
  onSubmit,
  isPending,
}: {
  mode?: 'create' | 'edit';
  showLine?: boolean;
  detailsValue: string;
  onDetailsChange: (next: string) => void;
  onCancel: () => void;
  onCollapseCancel?: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    syncTextareaHeight(textareaRef.current);
  }, []);

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[8px] border border-[var(--border-hairline)] bg-transparent px-2.5 py-2 flex items-stretch justify-between gap-2 transition-colors duration-150 focus-within:border-[var(--accent-primary)]"
    >
      <div className="w-3.5 shrink-0 flex flex-col items-center self-stretch">
        {mode === 'edit' && onCollapseCancel ? (
          <button
            type="button"
            onClick={onCollapseCancel}
            aria-label="Свернуть и отменить редактирование"
            title="Свернуть и отменить редактирование"
            className="inline-flex h-5 w-5 -mx-[3px] items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer shrink-0"
          >
            <ChevronDown className="h-3.5 w-3.5 rotate-180" />
          </button>
        ) : (
          <span className="flex h-5 items-center justify-center shrink-0">
            <ChevronDown className="h-3.5 w-3.5 rotate-180 text-[var(--text-muted)]" />
          </span>
        )}
        {showLine ? (
          <span
            aria-hidden="true"
            className="w-px flex-1 mt-1 mb-1 bg-[var(--border-strong)]/65 rounded-full"
          />
        ) : null}
      </div>
      <Textarea
        ref={textareaRef}
        plain
        autoFocus
        rows={1}
        aria-label="Описание замечания"
        placeholder="Замечание: работы, детали, договорённости..."
        value={detailsValue}
        onChange={(e) => {
          syncTextareaHeight(e.currentTarget);
          onDetailsChange(stripNewlines(e.target.value));
        }}
        className="flex-1 min-w-0 min-h-[20px] h-auto font-sans text-xs font-medium leading-5 overflow-hidden"
      />
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <button
          type="submit"
          disabled={isPending}
          aria-label="Сохранить замечание"
          title="Сохранить замечание"
          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10 transition-colors cursor-pointer disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Отменить редактирование"
          title="Отменить"
          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </form>
  );
}

function ClientViewBody({ activeClient }: { activeClient: ClientRecord }) {
  const addVisit = useAddVisitMutation();
  const updateVisit = useUpdateVisitMutation();
  const deleteVisit = useDeleteVisitMutation();
  const setPrimaryPhone = useSetPrimaryPhoneMutation();

  const phones = getClientPhones(activeClient);
  const primaryPhone = getPrimaryPhone(activeClient);
  const secondaryPhones = phones.filter((phone) => phone.id !== primaryPhone.id);
  const vehicles = getClientVehicles(activeClient);

  const allSortedVisits = [...activeClient.visits].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date),
  );
  const latestVisit = allSortedVisits[0];

  const [openVisitIds, setOpenVisitIds] = useState<string[]>(() => {
    if (vehicles.length > 0) {
      return vehicles
        .map((veh) => getVehicleVisits(activeClient, veh.id)[0]?.id)
        .filter((id): id is string => Boolean(id));
    }
    return allSortedVisits[0] ? [allSortedVisits[0].id] : [];
  });
  const [addingForVehicleId, setAddingForVehicleId] = useState<string | null>(null);
  const [newVisitDetails, setNewVisitDetails] = useState('');

  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [editVisitDetails, setEditVisitDetails] = useState('');
  const [deletingVisitId, setDeletingVisitId] = useState<string | null>(null);

  const toggleVisitOpen = (visitId: string) => {
    setDeletingVisitId((cur) => (cur === visitId ? null : cur));
    setOpenVisitIds((prev) =>
      prev.includes(visitId) ? prev.filter((id) => id !== visitId) : [...prev, visitId],
    );
  };

  const handleLogVisit = async (e: React.FormEvent, vehicleId?: string) => {
    e.preventDefault();
    const created = await addVisit.mutateAsync({
      id: activeClient.id,
      details: newVisitDetails,
      vehicleId,
    });
    setNewVisitDetails('');
    setAddingForVehicleId(null);
    setOpenVisitIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
  };

  const startEditingVisit = (visitId: string, fullText: string) => {
    setAddingForVehicleId(null);
    setDeletingVisitId(null);
    setEditingVisitId(visitId);
    setEditVisitDetails(fullText);
  };

  const handleCollapseCancelEdit = (visitId: string) => {
    setEditingVisitId(null);
    setOpenVisitIds((prev) => prev.filter((id) => id !== visitId));
  };

  const handleSaveVisitEdit = async (e: React.FormEvent, visitId: string) => {
    e.preventDefault();
    await updateVisit.mutateAsync({
      clientId: activeClient.id,
      visitId,
      details: editVisitDetails,
    });
    setEditingVisitId(null);
  };

  const renderVisitRows = (visitsList: ClientRecord['visits'], emptyText: string) => {
    if (visitsList.length === 0) {
      return <p className="text-xs text-[var(--text-muted)] px-2.5 py-1.5">{emptyText}</p>;
    }

    return (
      <div className="flex flex-col">
        {visitsList.map((visit) => {
          const heading = getVisitHeading(visit);
          const fullText = getVisitFullText(visit);
          const isEditingThis = editingVisitId === visit.id;
          const isDeletingThis = deletingVisitId === visit.id;
          const isOpen = openVisitIds.includes(visit.id);

          if (isEditingThis) {
            return (
              <VisitNoteForm
                key={visit.id}
                mode="edit"
                showLine
                detailsValue={editVisitDetails}
                onDetailsChange={setEditVisitDetails}
                onCancel={() => setEditingVisitId(null)}
                onCollapseCancel={() => handleCollapseCancelEdit(visit.id)}
                onSubmit={(e) => handleSaveVisitEdit(e, visit.id)}
                isPending={updateVisit.isPending}
              />
            );
          }

          if (!isOpen) {
            return (
              <button
                key={visit.id}
                type="button"
                aria-expanded={false}
                onClick={() => toggleVisitOpen(visit.id)}
                className="w-full rounded-[8px] border border-transparent px-2.5 py-2 flex items-start justify-between gap-2 text-left hover:bg-[var(--bg-hover)] transition-colors duration-150 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/25"
              >
                <span className="flex h-5 w-3.5 items-center justify-center shrink-0">
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150" />
                </span>
                <span className="text-xs font-medium leading-5 text-[var(--text-primary)] flex-1 min-w-0 truncate">
                  {heading}
                </span>
                <span className="flex h-5 items-center shrink-0 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                  {formatVisitDateTime(visit.date)}
                </span>
              </button>
            );
          }

          return (
            <div
              key={visit.id}
              className="rounded-[8px] border border-transparent px-2.5 py-2 flex items-stretch justify-between gap-2 transition-colors duration-150 hover:bg-[var(--bg-hover)]/45"
            >
              <button
                type="button"
                aria-expanded={true}
                onClick={() => toggleVisitOpen(visit.id)}
                className="flex-1 min-w-0 flex items-stretch gap-2 text-left cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/25 rounded-[4px]"
              >
                <span className="w-3.5 shrink-0 flex flex-col items-center self-stretch">
                  <span className="flex h-5 items-center justify-center shrink-0">
                    <ChevronDown className="h-3.5 w-3.5 rotate-180 text-[var(--text-muted)] transition-transform duration-150" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-px flex-1 mt-1 mb-1 bg-[var(--border-strong)]/65 rounded-full"
                  />
                </span>
                <span className="text-xs font-medium leading-5 text-[var(--text-primary)] flex-1 min-w-0 break-words">
                  {fullText}
                </span>
              </button>

              <div className="flex flex-col items-center gap-0.5 shrink-0">
                {isDeletingThis ? (
                  <>
                    <button
                      type="button"
                      aria-label="Отменить удаление замечания"
                      title="Отмена"
                      onClick={() => setDeletingVisitId(null)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Подтвердить удаление замечания"
                      title="Подтвердить удаление"
                      disabled={deleteVisit.isPending}
                      onClick={() =>
                        deleteVisit.mutate(
                          {
                            clientId: activeClient.id,
                            visitId: visit.id,
                          },
                          {
                            onSuccess: () => setDeletingVisitId(null),
                          },
                        )
                      }
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-label="Редактировать замечание"
                      title="Редактировать замечание"
                      onClick={() => startEditingVisit(visit.id, fullText)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Удалить замечание"
                      title="Удалить замечание"
                      onClick={() => setDeletingVisitId(visit.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-red-500 dark:hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hero section: primary phone dominant + quiet secondary phones + subdued client name */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <PhoneCopyTrigger
            size="hero"
            countryDigit={primaryPhone.country}
            phoneDigits={primaryPhone.digits}
          />
          {phones.length > 1 ? (
            <span className="text-[11px] font-medium text-[var(--accent-primary)]">Основной</span>
          ) : null}
        </div>

        {secondaryPhones.length > 0 ? (
          <div className="flex flex-col gap-1">
            {secondaryPhones.map((phone) => (
              <div key={phone.id} className="flex items-center justify-between gap-2">
                <PhoneCopyTrigger
                  size="compact"
                  countryDigit={phone.country}
                  phoneDigits={phone.digits}
                />
                <button
                  type="button"
                  disabled={setPrimaryPhone.isPending}
                  onClick={() =>
                    setPrimaryPhone.mutate({
                      clientId: activeClient.id,
                      phoneId: phone.id,
                    })
                  }
                  className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:underline underline-offset-2 cursor-pointer shrink-0"
                >
                  Сделать основным
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <h2 className="text-sm font-medium leading-snug text-[var(--text-secondary)] break-words [overflow-wrap:anywhere] pt-0.5">
          {activeClient.name}
        </h2>
      </div>

      {/* Key-value summary supporting one or multiple vehicles with click-to-copy plates */}
      <dl className="rounded-[10px] bg-[var(--bg-subtle)]/70 px-3 min-[375px]:px-3.5 py-1.5 divide-y divide-[var(--border-hairline)]/55 text-xs">
        {vehicles.length === 0 ? (
          <div className="py-2 flex items-baseline gap-2.5 min-[375px]:gap-3">
            <dt className="w-[88px] min-[375px]:w-[112px] shrink-0 text-[var(--text-muted)]">
              Автомобиль
            </dt>
            <dd className="flex-1 min-w-0 font-medium text-[var(--text-muted)]">Не указан</dd>
          </div>
        ) : vehicles.length === 1 ? (
          <>
            <div className="py-2 flex items-baseline gap-2.5 min-[375px]:gap-3">
              <dt className="w-[88px] min-[375px]:w-[112px] shrink-0 text-[var(--text-muted)]">
                Автомобиль
              </dt>
              <dd
                className={cn(
                  'flex-1 min-w-0 font-medium leading-snug break-words [overflow-wrap:anywhere]',
                  vehicles[0]?.carBrand ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]',
                )}
              >
                {vehicles[0]?.carBrand || 'Без марки'}
              </dd>
            </div>
            {vehicles[0]?.plateDigits ? (
              <div className="py-2 flex items-center gap-2.5 min-[375px]:gap-3">
                <dt className="w-[88px] min-[375px]:w-[112px] shrink-0 text-[var(--text-muted)]">
                  Госномер
                </dt>
                <dd className="flex-1 min-w-0">
                  <PlateCopyTrigger
                    countryDigit={vehicles[0].plateCountry ?? '7'}
                    plateDigits={vehicles[0].plateDigits}
                  />
                </dd>
              </div>
            ) : null}
          </>
        ) : (
          vehicles.map((vehicle, index) => (
            <div key={vehicle.id} className="py-2 flex items-start gap-2.5 min-[375px]:gap-3">
              <dt className="w-[88px] min-[375px]:w-[112px] shrink-0 text-[var(--text-muted)]">
                Авто {index + 1}
              </dt>
              <dd className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span
                  className={cn(
                    'font-medium leading-snug break-words [overflow-wrap:anywhere]',
                    vehicle.carBrand ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]',
                  )}
                >
                  {vehicle.carBrand || 'Без марки'}
                </span>
                {vehicle.plateDigits ? (
                  <PlateCopyTrigger
                    countryDigit={vehicle.plateCountry ?? '7'}
                    plateDigits={vehicle.plateDigits}
                  />
                ) : null}
              </dd>
            </div>
          ))
        )}

        <div className="py-2 flex items-center gap-2.5 min-[375px]:gap-3">
          <dt className="w-[88px] min-[375px]:w-[112px] shrink-0 text-[var(--text-muted)]">
            Скидка
          </dt>
          <dd className="flex-1 min-w-0 font-mono font-medium tabular-nums text-[var(--text-primary)]">
            {activeClient.discount !== undefined ? `${activeClient.discount}%` : 'Нет'}
          </dd>
        </div>

        {latestVisit ? (
          <div className="py-2 flex items-center gap-2.5 min-[375px]:gap-3">
            <dt className="w-[88px] min-[375px]:w-[112px] shrink-0 text-[var(--text-muted)]">
              Последний визит
            </dt>
            <dd className="flex-1 min-w-0 font-mono text-[11px] min-[375px]:text-xs tabular-nums text-[var(--text-primary)] break-words">
              {formatVisitDateTime(latestVisit.date)}
            </dd>
          </div>
        ) : null}
      </dl>

      {/* Visits & Remarks List grouped explicitly per car */}
      <div className="flex flex-col gap-3">
        {vehicles.length <= 1 ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-medium text-[var(--text-muted)] shrink-0">
                  Визиты и замечания
                </span>
                {vehicles[0] ? (
                  <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
                    ·{' '}
                    {vehicles[0].carBrand ||
                      (vehicles[0].plateDigits
                        ? formatFullPlate(vehicles[0].plateCountry ?? '7', vehicles[0].plateDigits)
                        : 'Авто')}
                  </span>
                ) : null}
                <span className="font-mono text-xs tabular-nums text-[var(--text-muted)] shrink-0">
                  · {allSortedVisits.length}
                </span>
              </div>
              <Button
                size="sm"
                variant={
                  addingForVehicleId === (vehicles[0]?.id ?? 'default') ? 'ghost' : 'secondary'
                }
                onClick={() => {
                  const targetKey = vehicles[0]?.id ?? 'default';
                  setEditingVisitId(null);
                  setDeletingVisitId(null);
                  setAddingForVehicleId((prev) => (prev === targetKey ? null : targetKey));
                  setNewVisitDetails('');
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                {addingForVehicleId === (vehicles[0]?.id ?? 'default') ? 'Скрыть' : 'Новый визит'}
              </Button>
            </div>

            {addingForVehicleId === (vehicles[0]?.id ?? 'default') ? (
              <VisitNoteForm
                mode="create"
                detailsValue={newVisitDetails}
                onDetailsChange={setNewVisitDetails}
                onCancel={() => {
                  setAddingForVehicleId(null);
                  setNewVisitDetails('');
                }}
                onSubmit={(e) => handleLogVisit(e, vehicles[0]?.id)}
                isPending={addVisit.isPending}
              />
            ) : null}

            {renderVisitRows(allSortedVisits, 'Визитов пока нет')}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Визиты и замечания по автомобилям · {allSortedVisits.length}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {vehicles.map((vehicle, carIndex) => {
                const carVisits = getVehicleVisits(activeClient, vehicle.id);
                const carLabel =
                  vehicle.carBrand ||
                  (vehicle.plateDigits
                    ? formatFullPlate(vehicle.plateCountry ?? '7', vehicle.plateDigits)
                    : '') ||
                  `Авто ${carIndex + 1}`;
                const isAddingHere = addingForVehicleId === vehicle.id;

                return (
                  <section
                    key={vehicle.id}
                    aria-label={`Замечания для ${carLabel}`}
                    className={cn(
                      'flex flex-col gap-1.5',
                      carIndex > 0 && 'pt-3 border-t border-[var(--border-hairline)]/65',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <Car className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {carLabel}
                        </span>
                        {vehicle.carBrand && vehicle.plateDigits ? (
                          <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                            {formatFullPlate(vehicle.plateCountry ?? '7', vehicle.plateDigits)}
                          </span>
                        ) : null}
                        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                          · {carVisits.length}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant={isAddingHere ? 'ghost' : 'secondary'}
                        aria-label={`Новый визит для ${carLabel}`}
                        onClick={() => {
                          setEditingVisitId(null);
                          setDeletingVisitId(null);
                          setAddingForVehicleId((prev) =>
                            prev === vehicle.id ? null : vehicle.id,
                          );
                          setNewVisitDetails('');
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isAddingHere ? 'Скрыть' : 'Новый визит'}
                      </Button>
                    </div>

                    {isAddingHere ? (
                      <VisitNoteForm
                        mode="create"
                        detailsValue={newVisitDetails}
                        onDetailsChange={setNewVisitDetails}
                        onCancel={() => {
                          setAddingForVehicleId(null);
                          setNewVisitDetails('');
                        }}
                        onSubmit={(e) => handleLogVisit(e, vehicle.id)}
                        isPending={addVisit.isPending}
                      />
                    ) : null}

                    {renderVisitRows(carVisits, 'По этому автомобилю визитов пока нет')}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ClientFormBody({
  activeClient,
  isEditing,
  clients,
  onDuplicateFound,
}: {
  activeClient?: ClientRecord;
  isEditing: boolean;
  clients: ClientRecord[];
  onDuplicateFound: (hasDuplicate: boolean) => void;
}) {
  const switchModalView = useUiStore((s) => s.switchModalView);
  const closeModal = useUiStore((s) => s.closeModal);
  const createClient = useCreateClientMutation();
  const updateClient = useUpdateClientMutation();

  const [focusedField, setFocusedField] = useState<FocusedField>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ClientFormInput, unknown, ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: getDefaultValues(isEditing ? activeClient : undefined),
  });

  const {
    fields: phoneFields,
    append: appendPhone,
    remove: removePhone,
  } = useFieldArray({
    control,
    name: 'phones',
  });

  const {
    fields: vehicleFields,
    append: appendVehicle,
    remove: removeVehicle,
  } = useFieldArray({
    control,
    name: 'vehicles',
  });

  const phonesValues = useWatch({ control, name: 'phones' }) ?? [];
  const nameValue = useWatch({ control, name: 'name' }) || '';
  const vehiclesValues = useWatch({ control, name: 'vehicles' }) ?? [];
  const includeVehicle = useWatch({ control, name: 'includeVehicle' });
  const includeExtra = useWatch({ control, name: 'includeExtra' });

  const ownPhoneKeys =
    isEditing && activeClient
      ? new Set(getClientPhones(activeClient).map((p) => normalizePhoneKey(p.country, p.digits)))
      : new Set<string>();

  const duplicateClient = phonesValues.reduce<ClientRecord | undefined>((found, item) => {
    if (found) return found;
    const key = normalizePhoneKey(item.country, item.digits);
    if (ownPhoneKeys.has(key)) return undefined;
    return findDuplicateClient(
      clients,
      item.country,
      item.digits,
      isEditing ? activeClient?.id : null,
    );
  }, undefined);

  const hasDuplicateValue = Boolean(duplicateClient);
  useEffect(() => {
    onDuplicateFound(hasDuplicateValue);
  }, [hasDuplicateValue, onDuplicateFound]);

  const activePhoneIndex = focusedField?.type === 'phone' ? focusedField.index : null;
  const activePhoneQuery =
    activePhoneIndex !== null ? extractDigits(phonesValues[activePhoneIndex]?.digits ?? '') : '';

  const phoneMatches =
    !isEditing && activePhoneIndex !== null && activePhoneQuery.length >= 2 && !duplicateClient
      ? clients
          .filter((item) =>
            getClientPhones(item).some((p) =>
              normalizePhoneKey(p.country, p.digits).includes(activePhoneQuery),
            ),
          )
          .slice(0, 5)
      : [];

  const cleanNameQuery = nameValue.trim().toLowerCase();
  const nameMatches =
    !isEditing && focusedField?.type === 'name' && cleanNameQuery.length >= 2
      ? clients.filter((item) => item.name.toLowerCase().includes(cleanNameQuery)).slice(0, 5)
      : [];

  const activeCarIndex = focusedField?.type === 'car' ? focusedField.index : null;
  const activeCarQuery =
    activeCarIndex !== null
      ? (vehiclesValues[activeCarIndex]?.carBrand ?? '').trim().toLowerCase()
      : '';

  const carBrandMatches =
    activeCarIndex !== null
      ? CAR_BRANDS.filter(
          (brand) => activeCarQuery.length === 0 || brand.toLowerCase().includes(activeCarQuery),
        ).slice(0, 6)
      : [];

  const carClientMatches =
    !isEditing && activeCarIndex !== null && activeCarQuery.length >= 2
      ? clients
          .flatMap((item) => {
            const matchedVehicle = getClientVehicles(item).find((veh) =>
              (veh.carBrand ?? '').toLowerCase().includes(activeCarQuery),
            );
            return matchedVehicle
              ? [{ client: item, carBrand: matchedVehicle.carBrand ?? '' }]
              : [];
          })
          .slice(0, 4)
      : [];

  const handleSetPrimaryFormPhone = (targetIndex: number) => {
    phoneFields.forEach((_, idx) => {
      setValue(`phones.${idx}.isPrimary`, idx === targetIndex, { shouldDirty: true });
    });
  };

  const handleRemoveFormPhone = (removeIndex: number) => {
    const wasPrimary = Boolean(phonesValues[removeIndex]?.isPrimary);
    removePhone(removeIndex);
    if (wasPrimary) {
      const nextPrimaryIndex = removeIndex === 0 ? 1 : 0;
      if (nextPrimaryIndex < phoneFields.length) {
        const adjustedIndex =
          nextPrimaryIndex > removeIndex ? nextPrimaryIndex - 1 : nextPrimaryIndex;
        window.setTimeout(() => {
          setValue(`phones.${adjustedIndex}.isPrimary`, true, { shouldDirty: true });
        }, 0);
      }
    }
  };

  const handleSmartPhonePaste = (index: number, raw: string) => {
    const digits = extractDigits(raw);
    const currentCountry = phonesValues[index]?.country || '7';
    const currentSpec = getCountrySpec(currentCountry);
    if (digits.length >= 11) {
      const first = digits[0] === '8' ? '7' : (digits[0] ?? '7');
      const spec = getCountrySpec(first);
      setValue(`phones.${index}.country`, first, { shouldValidate: true });
      setValue(`phones.${index}.digits`, digits.slice(1, 1 + spec.maxDigits), {
        shouldValidate: true,
      });
      return;
    }
    setValue(`phones.${index}.digits`, digits.slice(0, currentSpec.maxDigits), {
      shouldValidate: true,
    });
  };

  const onSubmit = async (values: ClientFormValues) => {
    if (duplicateClient) return;
    if (isEditing && activeClient) {
      const updated = await updateClient.mutateAsync({ id: activeClient.id, values });
      switchModalView('view', updated.id);
      return;
    }
    await createClient.mutateAsync(values);
    closeModal();
  };

  const { onBlur: registerNameBlur, ref: registerNameRef, ...nameRegisterProps } = register('name');

  return (
    <form
      id="client-workspace-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
    >
      {/* Compact multi-phone list under a single header */}
      <FieldRoot invalid={Boolean(errors.phones)} className="gap-1.5">
        <div className="flex h-5 items-center justify-between gap-2">
          <FieldLabel htmlFor="client-phone-digits-0">
            {phoneFields.length > 1 ? 'Телефоны' : 'Телефон'}
          </FieldLabel>
          <button
            type="button"
            onClick={() => appendPhone(createEmptyPhone(false))}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)] transition-colors cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Ещё номер
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {phoneFields.map((phoneFieldItem, index) => {
            const phoneVal = phonesValues[index];
            const phoneCountry = phoneVal?.country || '7';
            const phoneSpec = getCountrySpec(phoneCountry);
            const isPrimary = Boolean(phoneVal?.isPrimary);
            const phoneError = errors.phones?.[index];

            return (
              <div key={phoneFieldItem.id} className="relative flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 min-w-0">
                    <Controller
                      control={control}
                      name={`phones.${index}.digits`}
                      render={({ field }) => (
                        <CountryNumberInput
                          id={`client-phone-digits-${index}`}
                          ariaLabel="Номер телефона"
                          countryAriaLabel="Код страны"
                          prefixPlus
                          countryDigit={phoneCountry}
                          onCountryChange={(digit) =>
                            setValue(`phones.${index}.country`, digit, { shouldValidate: true })
                          }
                          formattedValue={formatSubscriberPhone(field.value, phoneCountry)}
                          onValueChange={(raw) => {
                            field.onChange(extractDigits(raw).slice(0, phoneSpec.maxDigits));
                          }}
                          onFocus={() => setFocusedField({ type: 'phone', index })}
                          onBlur={() =>
                            setFocusedField((cur) =>
                              cur?.type === 'phone' && cur.index === index ? null : cur,
                            )
                          }
                          onPaste={(e) => {
                            const text = e.clipboardData.getData('text');
                            if (extractDigits(text).length >= 11) {
                              e.preventDefault();
                              handleSmartPhonePaste(index, text);
                            }
                          }}
                          placeholder={phoneSpec.placeholder}
                          hasError={!!phoneError?.country || !!phoneError?.digits}
                        />
                      )}
                    />
                  </div>

                  {phoneFields.length > 1 ? (
                    <>
                      <button
                        type="button"
                        aria-pressed={isPrimary}
                        aria-label={isPrimary ? 'Основной телефон' : 'Сделать основным'}
                        title={isPrimary ? 'Основной номер' : 'Сделать основным'}
                        onClick={() => handleSetPrimaryFormPhone(index)}
                        className={cn(
                          'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border transition-colors cursor-pointer',
                          isPrimary
                            ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]',
                        )}
                      >
                        <Star className={cn('h-3.5 w-3.5', isPrimary && 'fill-current')} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Удалить телефон ${index + 1}`}
                        title="Удалить номер"
                        onClick={() => handleRemoveFormPhone(index)}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-red-500 hover:border-red-500/40 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : null}
                </div>

                {phoneError?.country ? (
                  <p className="text-xs text-red-500">{phoneError.country.message}</p>
                ) : phoneError?.digits ? (
                  <p className="text-xs text-red-500">{phoneError.digits.message}</p>
                ) : null}

                {activePhoneIndex === index && phoneMatches.length > 0 ? (
                  <ul
                    aria-label="Совпадения по телефону"
                    className="absolute left-0 right-0 top-full mt-1 z-30 max-h-44 scroll-stable rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]"
                  >
                    {phoneMatches.map((item) => {
                      const matchedPhone = getPrimaryPhone(item);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => switchModalView('view', item.id)}
                            className="w-full px-3 py-2 text-left hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 text-xs cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <CountryFlag digit={matchedPhone.country} />
                              <span className="font-mono tabular-nums font-medium shrink-0">
                                {formatFullPhone(matchedPhone.country, matchedPhone.digits)}
                              </span>
                              <span className="truncate text-[var(--text-secondary)]">
                                {item.name}
                              </span>
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                              Визит
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </FieldRoot>

      {duplicateClient ? (
        <div
          role="alert"
          className="rounded-[8px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-[var(--text-primary)]">
                Номер уже в базе · {duplicateClient.name}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => switchModalView('view', duplicateClient.id)}
                >
                  Открыть и добавить визит
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Name field with anchored lookup dropdown directly beneath it */}
      <div className="relative">
        <FieldRoot invalid={!!errors.name}>
          <FieldLabel htmlFor="client-name">Имя</FieldLabel>
          <Input
            id="client-name"
            placeholder="Алексей Волков"
            hasError={!!errors.name}
            ref={registerNameRef}
            {...nameRegisterProps}
            onFocus={() => setFocusedField({ type: 'name' })}
            onBlur={(e) => {
              void registerNameBlur(e);
              setFocusedField((cur) => (cur?.type === 'name' ? null : cur));
            }}
          />
          {errors.name ? <FieldError match>{errors.name.message}</FieldError> : null}
        </FieldRoot>

        {nameMatches.length > 0 ? (
          <ul
            aria-label="Совпадения по имени"
            className="absolute left-0 right-0 top-full mt-1 z-30 max-h-44 scroll-stable rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]"
          >
            {nameMatches.map((item) => {
              const primary = getPrimaryPhone(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => switchModalView('view', item.id)}
                    className="w-full px-3 py-2 text-left hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {item.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                      <CountryFlag digit={primary.country} />
                      {formatFullPhone(primary.country, primary.digits)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      {/* Optional compact sections */}
      <div className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <Controller
            control={control}
            name="includeVehicle"
            render={({ field }) => (
              <Checkbox
                id="toggle-vehicle"
                label="Автомобиль и госномер"
                checked={field.value}
                onCheckedChange={(checked) => {
                  const next = Boolean(checked);
                  field.onChange(next);
                  if (next && vehicleFields.length === 0) {
                    appendVehicle(createEmptyVehicle());
                  }
                }}
              />
            )}
          />
          {includeVehicle ? (
            <button
              type="button"
              onClick={() => appendVehicle(createEmptyVehicle())}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)] transition-colors cursor-pointer shrink-0"
            >
              <Plus className="h-3 w-3" />
              Ещё авто
            </button>
          ) : null}
        </div>

        {includeVehicle ? (
          <div className="flex flex-col gap-2 pl-0.5">
            <div
              className={cn(
                'hidden min-[440px]:grid min-[440px]:grid-cols-[minmax(0,1fr)_172px] gap-1.5 text-[11px] font-medium text-[var(--text-muted)]',
                vehicleFields.length > 1 && 'pr-[42px]',
              )}
            >
              <span>Марка и модель</span>
              <span>Госномер</span>
            </div>

            {vehicleFields.map((fieldItem, index) => {
              const vehicleVal = vehiclesValues[index];
              const plateCountry = vehicleVal?.plateCountry || '7';
              const vehicleError = errors.vehicles?.[index];

              return (
                <div key={fieldItem.id} className="flex flex-col gap-1">
                  <div className="flex flex-col min-[440px]:flex-row min-[440px]:items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                      <Controller
                        control={control}
                        name={`vehicles.${index}.carBrand`}
                        render={({ field }) => (
                          <Input
                            id={`client-car-brand-${index}`}
                            aria-label="Марка и модель"
                            placeholder="Марка и модель..."
                            hasError={!!vehicleError?.carBrand}
                            value={field.value}
                            onChange={field.onChange}
                            onFocus={() => setFocusedField({ type: 'car', index })}
                            onBlur={() => {
                              field.onBlur();
                              setFocusedField((cur) =>
                                cur?.type === 'car' && cur.index === index ? null : cur,
                              );
                            }}
                          />
                        )}
                      />

                      {activeCarIndex === index &&
                      (carBrandMatches.length > 0 || carClientMatches.length > 0) ? (
                        <section
                          aria-label="Марки и совпадения авто"
                          className="absolute left-0 right-0 top-full mt-1 z-30 max-h-48 scroll-stable rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)]"
                        >
                          {carClientMatches.map(({ client: matchedClient, carBrand }) => (
                            <button
                              key={`${matchedClient.id}-${carBrand}`}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => switchModalView('view', matchedClient.id)}
                              className="w-full px-3 py-2 text-left hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 text-xs cursor-pointer"
                            >
                              <span className="truncate font-medium text-[var(--text-primary)]">
                                {carBrand} · {matchedClient.name}
                              </span>
                              <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                                Открыть
                              </span>
                            </button>
                          ))}
                          {carBrandMatches.map((brand) => (
                            <button
                              key={brand}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                setValue(`vehicles.${index}.carBrand`, `${brand} `, {
                                  shouldValidate: true,
                                });
                                setFocusedField(null);
                              }}
                              className="w-full px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] text-xs text-[var(--text-primary)] cursor-pointer"
                            >
                              {brand}
                            </button>
                          ))}
                        </section>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex-1 min-[440px]:flex-none min-[440px]:w-[172px]">
                        <Controller
                          control={control}
                          name={`vehicles.${index}.plateDigits`}
                          render={({ field }) => (
                            <CountryNumberInput
                              compact
                              id={`client-plate-digits-${index}`}
                              ariaLabel="Цифры госномера"
                              countryAriaLabel="Код страны номера машины"
                              countryDigit={plateCountry}
                              onCountryChange={(digit) =>
                                setValue(`vehicles.${index}.plateCountry`, digit, {
                                  shouldValidate: true,
                                })
                              }
                              formattedValue={formatPlateDigits(field.value, plateCountry)}
                              onValueChange={(raw) =>
                                field.onChange(extractDigits(raw).slice(0, 9))
                              }
                              placeholder="777-199"
                              hasError={!!vehicleError?.plateCountry || !!vehicleError?.plateDigits}
                            />
                          )}
                        />
                      </div>

                      {vehicleFields.length > 1 ? (
                        <button
                          type="button"
                          aria-label={`Удалить автомобиль ${index + 1}`}
                          title="Удалить автомобиль"
                          onClick={() => removeVehicle(index)}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-red-500 hover:border-red-500/40 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {vehicleError?.carBrand ? (
                    <p className="text-xs text-red-500">{vehicleError.carBrand.message}</p>
                  ) : vehicleError?.plateCountry ? (
                    <p className="text-xs text-red-500">{vehicleError.plateCountry.message}</p>
                  ) : vehicleError?.plateDigits ? (
                    <p className="text-xs text-red-500">{vehicleError.plateDigits.message}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        <Controller
          control={control}
          name="includeExtra"
          render={({ field }) => (
            <Checkbox
              id="toggle-extra"
              label={isEditing ? 'Скидка' : 'Скидка и заметка первого визита'}
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
            />
          )}
        />

        {includeExtra ? (
          <div className="rounded-[8px] bg-[var(--bg-subtle)]/45 p-3 flex flex-col gap-3">
            <FieldRoot invalid={!!errors.discount}>
              <FieldLabel htmlFor="client-discount">Скидка (%)</FieldLabel>
              <Input
                id="client-discount"
                inputMode="numeric"
                placeholder="10"
                className="w-28 font-mono tabular-nums"
                hasError={!!errors.discount}
                {...register('discount')}
              />
              {errors.discount ? <FieldError match>{errors.discount.message}</FieldError> : null}
            </FieldRoot>

            {!isEditing ? (
              <FieldRoot invalid={!!errors.visitDetails}>
                <FieldLabel htmlFor="client-visit-details">Замечание</FieldLabel>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-transparent px-2.5 py-2 transition-colors duration-150 focus-within:border-[var(--accent-primary)]">
                  <Textarea
                    plain
                    rows={2}
                    id="client-visit-details"
                    placeholder="Замечание: работы, детали, договорённости..."
                    className="min-h-[44px] h-auto text-xs font-medium leading-5"
                    hasError={!!errors.visitDetails}
                    {...register('visitDetails')}
                  />
                </div>
              </FieldRoot>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}

export function ClientWorkspaceModal() {
  const modalOpen = useUiStore((s) => s.modalOpen);
  const modalView = useUiStore((s) => s.modalView);
  const activeClientId = useUiStore((s) => s.activeClientId);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const onlyWithCar = useUiStore((s) => s.onlyWithCar);
  const sortBy = useUiStore((s) => s.sortBy);
  const sortDir = useUiStore((s) => s.sortDir);
  const switchModalView = useUiStore((s) => s.switchModalView);
  const closeModal = useUiStore((s) => s.closeModal);

  const { data: clients = [], isLoading } = useClientsQuery();
  const orderedClients = filterAndSortClients(clients, {
    searchQuery,
    onlyWithCar,
    sortBy,
    sortDir,
  });
  const navClients =
    orderedClients.some((c) => c.id === activeClientId) || orderedClients.length === 0
      ? orderedClients
      : clients;
  const activeIndex = navClients.findIndex((c) => c.id === activeClientId);
  const activeClient = clients.find((c) => c.id === activeClientId);

  const { data: snapshots = {} } = useClientSnapshotsQuery();
  const saveSnapshot = useSaveClientSnapshotMutation();
  const restoreSnapshot = useRestoreClientSnapshotMutation();
  const deleteClient = useDeleteClientMutation();
  const [hasDuplicate, setHasDuplicate] = useState(false);

  const isEditing = modalView === 'edit' && Boolean(activeClient);
  const isFormView = modalView === 'create' || isEditing;

  const savedSnapshot = activeClient ? snapshots[activeClient.id] : undefined;
  const canRestoreSnapshot = Boolean(
    activeClient && savedSnapshot && JSON.stringify(savedSnapshot) !== JSON.stringify(activeClient),
  );

  const handleConfirmDelete = async () => {
    if (!activeClient) return;
    await deleteClient.mutateAsync(activeClient.id);
    closeModal();
  };

  const modalTitle =
    modalView === 'create'
      ? 'Новый клиент'
      : modalView === 'edit'
        ? 'Редактирование'
        : modalView === 'confirm_delete'
          ? 'Удалить запись'
          : 'Карточка клиента';

  const modalDescription =
    modalView === 'create'
      ? 'При совпадении выберите клиента для нового визита'
      : modalView === 'edit' || modalView === 'confirm_delete'
        ? activeClient?.name
        : undefined;

  const showTopClientPager = modalView !== 'create' && activeIndex >= 0 && navClients.length > 0;

  const headerPager = showTopClientPager ? (
    <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0 flex-wrap">
      <RecordPager
        current={activeIndex + 1}
        total={navClients.length}
        unitLabel="клиент"
        onChange={(nextOneBased) => {
          const target = navClients[nextOneBased - 1];
          if (!target) return;
          setHasDuplicate(false);
          switchModalView(modalView === 'confirm_delete' ? 'view' : modalView, target.id);
        }}
      />
      {modalView === 'view' && activeClient ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Сохранить точку"
            title={
              savedSnapshot
                ? 'Обновить сохранённую копию карточки'
                : 'Сохранить версию карточки для отката'
            }
            disabled={saveSnapshot.isPending}
            onClick={() => saveSnapshot.mutate(activeClient)}
            className="inline-flex h-8 sm:h-7 items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-control)] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-40"
          >
            <BookmarkCheck className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Копия</span>
          </button>
          <button
            type="button"
            aria-label="Откатить"
            title="Откатить карточку к сохранённой копии"
            disabled={!canRestoreSnapshot || restoreSnapshot.isPending}
            onClick={() => restoreSnapshot.mutate(activeClient.id)}
            className="inline-flex h-8 sm:h-7 items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-control)] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Откатить</span>
          </button>
        </div>
      ) : null}
    </div>
  ) : undefined;

  const primaryPhone = activeClient ? getPrimaryPhone(activeClient) : undefined;

  const drawerFooter = (() => {
    if (modalView === 'view' && activeClient && primaryPhone) {
      return (
        <>
          <Button
            variant="ghost"
            size="sm"
            className="px-2 min-[375px]:px-3 text-red-600 hover:text-red-500 hover:bg-red-500/10 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-500/15"
            onClick={() => switchModalView('confirm_delete')}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Удалить
          </Button>
          <div className="flex items-center gap-1.5 min-[375px]:gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="px-2.5 min-[375px]:px-3"
              onClick={() => switchModalView('edit')}
            >
              <Pencil className="h-3.5 w-3.5" />
              Изменить
            </Button>
            <a
              href={toTelHref(primaryPhone.country, primaryPhone.digits)}
              className="inline-flex h-9 md:h-8 items-center gap-1.5 rounded-[7px] bg-[var(--accent-primary)] px-3 min-[375px]:px-3.5 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-primary-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              <Phone className="h-3.5 w-3.5" />
              Позвонить
            </a>
          </div>
        </>
      );
    }

    if (modalView === 'confirm_delete' && activeClient) {
      return (
        <>
          <Button variant="secondary" size="sm" onClick={() => switchModalView('view')}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleConfirmDelete}
            disabled={deleteClient.isPending}
          >
            {deleteClient.isPending ? 'Удаление...' : 'Удалить'}
          </Button>
        </>
      );
    }

    if (isFormView) {
      return (
        <>
          <div>
            {isEditing ? (
              <Button variant="ghost" size="sm" onClick={() => switchModalView('view')}>
                <ArrowLeft className="h-3.5 w-3.5" />К карточке
              </Button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={closeModal}>
              Отмена
            </Button>
            <Button
              type="submit"
              form="client-workspace-form"
              variant="accent"
              size="sm"
              disabled={hasDuplicate}
            >
              {isEditing ? 'Сохранить' : 'Добавить'}
            </Button>
          </div>
        </>
      );
    }

    return undefined;
  })();

  return (
    <DialogRoot
      open={modalOpen}
      onOpenChange={(open) => {
        if (!open) closeModal();
      }}
    >
      <DialogContent
        title={modalTitle}
        description={modalDescription}
        headerContent={headerPager}
        footer={drawerFooter}
      >
        {isLoading && modalView !== 'create' && !activeClient ? <ClientCardSkeleton /> : null}

        {modalView === 'view' && activeClient ? (
          <ClientViewBody key={activeClient.id} activeClient={activeClient} />
        ) : null}

        {modalView === 'confirm_delete' && activeClient && primaryPhone ? (
          <div className="flex flex-col gap-3 py-2">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Удалить клиента{' '}
              <strong className="text-[var(--text-primary)]">{activeClient.name}</strong> (
              <span className="font-mono tabular-nums">
                {formatFullPhone(primaryPhone.country, primaryPhone.digits)}
              </span>
              ) и всю историю визитов?
            </p>
          </div>
        ) : null}

        {isFormView ? (
          <ClientFormBody
            key={isEditing && activeClient ? `edit-${activeClient.id}` : 'create'}
            activeClient={activeClient}
            isEditing={isEditing}
            clients={clients}
            onDuplicateFound={setHasDuplicate}
          />
        ) : null}
      </DialogContent>
    </DialogRoot>
  );
}
