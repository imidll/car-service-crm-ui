import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { stripNewlines } from '@/components/ui/textarea';
import {
  type ClientFormValues,
  type ClientRecord,
  getClientPhones,
  getClientVehicles,
  getPrimaryPhone,
  type PhoneEntry,
  type VehicleEntry,
  type VisitEntry,
} from '@/features/clients/schema';
import { extractDigits, formatFullPhone, normalizePhoneKey } from '@/lib/formatters';
import type { SortColumn, SortDirection } from '@/stores/ui-store';

const STORAGE_KEY = 'car-service-crm-ui:clients:v4';
const SNAPSHOTS_STORAGE_KEY = 'car-service-crm-ui:snapshots:v1';

const SEED_CLIENTS: ClientRecord[] = [
  {
    id: 'cli-1',
    name: 'Алексей Волков',
    phones: [
      { id: 'ph-101', country: '7', digits: '9164821930', isPrimary: true },
      { id: 'ph-102', country: '7', digits: '9035124400', isPrimary: false },
    ],
    phoneCountry: '7',
    phoneDigits: '9164821930',
    vehicles: [
      {
        id: 'veh-101',
        carBrand: 'BMW X5',
        plateCountry: '7',
        plateDigits: '777199',
      },
      {
        id: 'veh-102',
        carBrand: 'Porsche Cayenne',
        plateCountry: '7',
        plateDigits: '555777',
      },
    ],
    carBrand: 'BMW X5',
    plateCountry: '7',
    plateDigits: '777199',
    discount: 10,
    visits: [
      {
        id: 'v-101',
        date: '2026-12-10T10:30:00Z',
        vehicleId: 'veh-101',
        title: 'Плановое ТО',
        details:
          'Замена синтетического масла 5W-30, масляного и воздушного фильтров. Просит звонить перед согласованием работ свыше 5 000 ₽.',
      },
      {
        id: 'v-102',
        date: '2026-09-18T14:15:00Z',
        vehicleId: 'veh-102',
        details:
          'Замена передних тормозных колодок и проточка дисков. Остаток задних колодок около 45%, рекомендована проверка через 10 000 км.',
      },
      {
        id: 'v-103',
        date: '2026-05-04T09:00:00Z',
        vehicleId: 'veh-101',
        title: 'Шиномонтаж',
        details: 'Сезонная переобувка R20, балансировка и регулировка углов установки колёс.',
      },
    ],
    updatedAt: '2026-12-10T10:30:00Z',
  },
  {
    id: 'cli-long-1',
    name: 'Константинопольский-Александровский Александр Владиславович',
    phones: [
      { id: 'ph-l1', country: '7', digits: '9998887766', isPrimary: true },
      { id: 'ph-l2', country: '7', digits: '9261112233', isPrimary: false },
    ],
    phoneCountry: '7',
    phoneDigits: '9998887766',
    vehicles: [
      {
        id: 'veh-l1',
        carBrand: 'Mercedes-Benz Maybach S680 4MATIC Long Executive Edition',
        plateCountry: '7',
        plateDigits: '999777',
      },
      {
        id: 'veh-l2',
        carBrand: 'Land Rover Range Rover Autobiography',
        plateCountry: '7',
        plateDigits: '001777',
      },
    ],
    carBrand: 'Mercedes-Benz Maybach S680 4MATIC Long Executive Edition',
    plateCountry: '7',
    plateDigits: '999777',
    discount: 15,
    visits: [
      {
        id: 'v-l1',
        date: '2026-12-12T11:00:00Z',
        vehicleId: 'veh-l1',
        details:
          'Использованы исключительно оригинальные расходники, выполнена замена масла ДВС, АКПП, редукторов и тормозной жидкости. После завершения работ проверено давление во всех колёсах, старые фильтры упакованы в багажник согласно договорённости до 18:00.',
      },
      {
        id: 'v-l2',
        date: '2026-10-03T15:20:00Z',
        vehicleId: 'veh-l2',
        title: 'Пневмоподвеска',
        details: 'Комплексная компьютерная диагностика пневмоподвески, калибровка уровня кузова.',
      },
    ],
    updatedAt: '2026-12-12T11:00:00Z',
  },
  {
    id: 'cli-2',
    name: 'Дмитрий Соколов',
    phoneCountry: '7',
    phoneDigits: '9263104482',
    carBrand: 'Toyota Camry',
    plateCountry: '7',
    plateDigits: '45077',
    visits: [
      {
        id: 'v-201',
        date: '2026-12-08T16:40:00Z',
        details: 'Диагностика передней подвески. Выявлен люфт правой стойки стабилизатора.',
      },
      {
        id: 'v-202',
        date: '2026-07-22T11:20:00Z',
        title: 'Замена масла АКПП',
        details: 'Частичная замена трансмиссионной жидкости ATF WS и фильтра поддона.',
      },
    ],
    updatedAt: '2026-12-08T16:40:00Z',
  },
  {
    id: 'cli-3',
    name: 'Елена Морозова',
    phoneCountry: '3',
    phoneDigits: '75297742815',
    carBrand: 'Kia Sportage',
    plateCountry: '3',
    plateDigits: '48127',
    visits: [
      {
        id: 'v-301',
        date: '2026-12-05T14:20:00Z',
        title: 'Кондиционер',
        details: 'Вакуумирование, проверка герметичности и дозаправка фреона. Звонить после 11:00.',
      },
    ],
    updatedAt: '2026-12-05T14:20:00Z',
  },
  {
    id: 'cli-4',
    name: 'Сергей Ковалёв',
    phoneCountry: '7',
    phoneDigits: '9852209134',
    visits: [
      {
        id: 'v-401',
        date: '2026-12-04T19:05:00Z',
        details: 'Первичный осмотр тормозной системы и считывание кодов ошибок ЭБУ.',
      },
    ],
    updatedAt: '2026-12-04T19:05:00Z',
  },
  {
    id: 'cli-5',
    name: 'Игорь Мельников',
    phoneCountry: '7',
    phoneDigits: '9156093312',
    carBrand: 'Audi A6',
    plateCountry: '7',
    plateDigits: '905777',
    discount: 5,
    visits: [
      {
        id: 'v-501',
        date: '2026-12-01T12:10:00Z',
        title: 'Диагностика ДВС',
        details: 'Компьютерная диагностика системы впрыска, сброс сервисного интервала.',
      },
      {
        id: 'v-502',
        date: '2026-08-14T15:00:00Z',
        details: 'Замена комплекта свечей зажигания и катушки второго цилиндра.',
      },
    ],
    updatedAt: '2026-12-01T12:10:00Z',
  },
  {
    id: 'cli-6',
    name: 'Антон Захаров',
    phoneCountry: '7',
    phoneDigits: '9648814027',
    carBrand: 'Skoda Octavia',
    plateCountry: '7',
    plateDigits: '312150',
    visits: [
      {
        id: 'v-601',
        date: '2026-11-28T15:30:00Z',
        title: 'Замена цепи ГРМ',
        details: 'Замена цепи, натяжителя, успокоителей и сальника коленвала.',
      },
    ],
    updatedAt: '2026-11-28T15:30:00Z',
  },
  {
    id: 'cli-7',
    name: 'Максим Белов',
    phoneCountry: '7',
    phoneDigits: '9254407819',
    carBrand: 'Volkswagen Tiguan',
    plateCountry: '7',
    plateDigits: '619797',
    visits: [
      {
        id: 'v-701',
        date: '2026-11-25T10:00:00Z',
        details: 'Хранение зимнего комплекта колёс R18 на складе, стеллаж B4, и балансировка.',
      },
      {
        id: 'v-702',
        date: '2026-06-11T13:45:00Z',
        title: 'ТО-60',
        details: 'Замена масел, фильтров и тормозной жидкости.',
      },
    ],
    updatedAt: '2026-11-25T10:00:00Z',
  },
  {
    id: 'cli-8',
    name: 'Ольга Смирнова',
    phoneCountry: '1',
    phoneDigits: '4155550192',
    visits: [
      {
        id: 'v-801',
        date: '2026-11-21T17:45:00Z',
        details: 'Консультация по электрике, проверка генератора и заряда АКБ.',
      },
    ],
    updatedAt: '2026-11-21T17:45:00Z',
  },
  {
    id: 'cli-9',
    name: 'Виктор Орлов',
    phoneCountry: '7',
    phoneDigits: '9775392041',
    carBrand: 'Mercedes-Benz E200',
    plateCountry: '7',
    plateDigits: '200777',
    discount: 15,
    visits: [
      {
        id: 'v-901',
        date: '2026-11-19T09:20:00Z',
        title: 'Передняя подвеска',
        details: 'Замена нижних рычагов передней подвески и проверка сход-развала.',
      },
    ],
    updatedAt: '2026-11-19T09:20:00Z',
  },
  {
    id: 'cli-10',
    name: 'Павел Крылов',
    phoneCountry: '4',
    phoneDigits: '9171234567',
    carBrand: 'Hyundai Tucson',
    plateCountry: '4',
    plateDigits: '118204',
    visits: [
      {
        id: 'v-1001',
        date: '2026-11-15T18:10:00Z',
        details: 'Регулировка света фар на стенде и замена ксеноновых ламп.',
      },
    ],
    updatedAt: '2026-11-15T18:10:00Z',
  },
  {
    id: 'cli-11',
    name: 'Наталья Жукова',
    phoneCountry: '7',
    phoneDigits: '9093416680',
    carBrand: 'Mazda CX-5',
    plateCountry: '7',
    plateDigits: '881177',
    visits: [
      {
        id: 'v-1101',
        date: '2026-11-12T11:50:00Z',
        title: 'АКБ',
        details: 'Замена аккумулятора на AGM 65Ah, прописка в системе управления зарядом.',
      },
    ],
    updatedAt: '2026-11-12T11:50:00Z',
  },
  {
    id: 'cli-12',
    name: 'Роман Титов',
    phoneCountry: '7',
    phoneDigits: '9167023955',
    carBrand: 'Lexus RX350',
    plateCountry: '7',
    plateDigits: '350799',
    discount: 10,
    visits: [
      {
        id: 'v-1201',
        date: '2026-11-10T14:00:00Z',
        details: 'Запись только к мастеру Илье. Выполнено ТО и промывка пакета радиаторов.',
      },
    ],
    updatedAt: '2026-11-10T14:00:00Z',
  },
  {
    id: 'cli-13',
    name: 'Артём Громов',
    phoneCountry: '7',
    phoneDigits: '9215048811',
    carBrand: 'Volvo XC60',
    plateCountry: '7',
    plateDigits: '412178',
    visits: [
      {
        id: 'v-1301',
        date: '2026-11-08T10:15:00Z',
        details: 'Замена угольного фильтра салона и антибактериальная обработка испарителя.',
      },
    ],
    updatedAt: '2026-11-08T10:15:00Z',
  },
  {
    id: 'cli-14',
    name: 'Тимур Алиев',
    phoneCountry: '9',
    phoneDigits: '05324198200',
    carBrand: 'Porsche Cayenne',
    plateCountry: '9',
    plateDigits: '348812',
    visits: [
      {
        id: 'v-1401',
        date: '2026-11-05T13:00:00Z',
        title: 'Пневмоподвеска',
        details: 'Диагностика компрессора пневмоподвески и калибровка датчиков высоты.',
      },
    ],
    updatedAt: '2026-11-05T13:00:00Z',
  },
  {
    id: 'cli-15',
    name: 'Михаил Лебедев',
    phoneCountry: '7',
    phoneDigits: '9031124900',
    carBrand: 'Ford Focus',
    plateCountry: '7',
    plateDigits: '19877',
    visits: [
      {
        id: 'v-1501',
        date: '2026-11-03T16:00:00Z',
        title: 'Сцепление',
        details: 'Замена комплекта сцепления, выжимного подшипника и прокачка гидропривода.',
      },
    ],
    updatedAt: '2026-11-03T16:00:00Z',
  },
  {
    id: 'cli-16',
    name: 'Светлана Попова',
    phoneCountry: '7',
    phoneDigits: '9168802411',
    carBrand: 'Mini Cooper',
    plateCountry: '7',
    plateDigits: '701799',
    visits: [
      {
        id: 'v-1601',
        date: '2026-10-30T11:30:00Z',
        details: 'Плановое ТО-1 с проверкой уровня технических жидкостей.',
      },
    ],
    updatedAt: '2026-10-30T11:30:00Z',
  },
  {
    id: 'cli-17',
    name: 'Денис Фёдоров',
    phoneCountry: '7',
    phoneDigits: '9267450019',
    visits: [
      {
        id: 'v-1701',
        date: '2026-10-27T09:40:00Z',
        details: 'Проверка геометрии кузова и диагностика ходовой части.',
      },
    ],
    updatedAt: '2026-10-27T09:40:00Z',
  },
  {
    id: 'cli-18',
    name: 'Андрей Кузнецов',
    phoneCountry: '7',
    phoneDigits: '9853017744',
    carBrand: 'Nissan X-Trail',
    plateCountry: '7',
    plateDigits: '620190',
    visits: [
      {
        id: 'v-1801',
        date: '2026-10-24T15:10:00Z',
        title: 'Вариатор',
        details: 'Замена масла вариатора NS-3 со снятием поддона и заменой фильтра тонкой очистки.',
      },
    ],
    updatedAt: '2026-10-24T15:10:00Z',
  },
];

const SEED_VISIT_VEHICLE_MAP: Record<string, string> = Object.fromEntries(
  SEED_CLIENTS.flatMap((client) =>
    client.visits
      .filter((visit): visit is VisitEntry & { vehicleId: string } => Boolean(visit.vehicleId))
      .map((visit) => [visit.id, visit.vehicleId]),
  ),
);

function normalizeClientRecord(record: ClientRecord): ClientRecord {
  const phones = getClientPhones(record);
  const primaryPhone = phones.find((item) => item.isPrimary) ?? phones[0];
  const vehicles = getClientVehicles(record);
  const vehicleIds = new Set(vehicles.map((item) => item.id));
  const firstVehicle = vehicles[0];
  const visits = record.visits.map((visit) => {
    if (visit.vehicleId) return visit;
    const mappedVehicleId = SEED_VISIT_VEHICLE_MAP[visit.id];
    if (mappedVehicleId && vehicleIds.has(mappedVehicleId)) {
      return { ...visit, vehicleId: mappedVehicleId };
    }
    return visit;
  });
  return {
    ...record,
    phones,
    phoneCountry: primaryPhone?.country ?? record.phoneCountry,
    phoneDigits: primaryPhone?.digits ?? record.phoneDigits,
    vehicles,
    carBrand: firstVehicle?.carBrand,
    plateCountry: firstVehicle?.plateCountry,
    plateDigits: firstVehicle?.plateDigits,
    visits,
  };
}

function readClients(): ClientRecord[] {
  if (typeof window === 'undefined') return SEED_CLIENTS.map(normalizeClientRecord);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const normalized = SEED_CLIENTS.map(normalizeClientRecord);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      return normalized;
    }
    const parsed = JSON.parse(raw) as ClientRecord[];
    return Array.isArray(parsed)
      ? parsed.map(normalizeClientRecord)
      : SEED_CLIENTS.map(normalizeClientRecord);
  } catch {
    return SEED_CLIENTS.map(normalizeClientRecord);
  }
}

function writeClients(clients: ClientRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
  } catch {
    // Ignore storage quota issues.
  }
}

export function findDuplicateClient(
  clients: ClientRecord[],
  phoneCountry: string,
  phoneDigits: string,
  excludeId?: string | null,
): ClientRecord | undefined {
  const targetKey = normalizePhoneKey(phoneCountry, phoneDigits);
  if (targetKey.length < 4) return undefined;
  return clients.find(
    (c) =>
      c.id !== excludeId &&
      getClientPhones(c).some((p) => normalizePhoneKey(p.country, p.digits) === targetKey),
  );
}

function findDuplicateAmongPhones(
  clients: ClientRecord[],
  phones: Array<{ country: string; digits: string }>,
  excludeId?: string | null,
): ClientRecord | undefined {
  for (const phone of phones) {
    const match = findDuplicateClient(clients, phone.country, phone.digits, excludeId);
    if (match) return match;
  }
  return undefined;
}

export function filterAndSortClients(
  clients: ClientRecord[],
  {
    searchQuery,
    onlyWithCar,
    sortBy,
    sortDir,
  }: {
    searchQuery: string;
    onlyWithCar: boolean;
    sortBy: SortColumn | null;
    sortDir: SortDirection | null;
  },
): ClientRecord[] {
  const normalizedText = searchQuery.trim().toLowerCase();
  const normalizedDigits = extractDigits(searchQuery);

  const filtered = clients.filter((client) => {
    const vehicles = getClientVehicles(client);
    const phones = getClientPhones(client);
    if (onlyWithCar && vehicles.length === 0) {
      return false;
    }
    if (!normalizedText && !normalizedDigits) {
      return true;
    }

    const carMatch = vehicles.some((v) =>
      (v.carBrand ?? '').toLowerCase().includes(normalizedText),
    );
    const nameMatch = client.name.toLowerCase().includes(normalizedText);
    const visitMatch = client.visits.some(
      (v) =>
        (v.title ?? '').toLowerCase().includes(normalizedText) ||
        v.details.toLowerCase().includes(normalizedText),
    );
    const plateMatch =
      normalizedDigits.length > 0 &&
      vehicles.some((v) => (v.plateDigits ?? '').includes(normalizedDigits));
    const phoneMatch = phones.some((p) => {
      const fullPhone = formatFullPhone(p.country, p.digits).toLowerCase();
      const phoneKey = normalizePhoneKey(p.country, p.digits);
      return (
        fullPhone.includes(normalizedText) ||
        (normalizedDigits.length > 0 && phoneKey.includes(normalizedDigits))
      );
    });

    return nameMatch || carMatch || visitMatch || plateMatch || phoneMatch;
  });

  if (!sortBy || !sortDir) return filtered;
  const dir = sortDir === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name, 'ru') * dir;
    }
    if (sortBy === 'phone') {
      const p1 = getPrimaryPhone(a);
      const p2 = getPrimaryPhone(b);
      const pa = normalizePhoneKey(p1.country, p1.digits);
      const pb = normalizePhoneKey(p2.country, p2.digits);
      return pa.localeCompare(pb) * dir;
    }
    if (sortBy === 'car') {
      const ca = (getClientVehicles(a)[0]?.carBrand ?? '').toLowerCase();
      const cb = (getClientVehicles(b)[0]?.carBrand ?? '').toLowerCase();
      return ca.localeCompare(cb, 'ru') * dir;
    }
    return (a.visits.length - b.visits.length) * dir;
  });
}

const clientsKeys = {
  all: ['clients'] as const,
  snapshots: ['client-snapshots'] as const,
};

function readSnapshots(): Record<string, ClientRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, ClientRecord>) : {};
    const snapshots = parsed && typeof parsed === 'object' ? { ...parsed } : {};
    const clients = readClients();
    let changed = false;
    for (const client of clients) {
      if (!snapshots[client.id]) {
        snapshots[client.id] = JSON.parse(JSON.stringify(client)) as ClientRecord;
        changed = true;
      }
    }
    if (changed) {
      writeSnapshots(snapshots);
    }
    return snapshots;
  } catch {
    return {};
  }
}

function writeSnapshots(snapshots: Record<string, ClientRecord>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(snapshots));
  } catch {
    // Ignore storage quota issues.
  }
}

export function useClientsQuery() {
  return useQuery({
    queryKey: clientsKeys.all,
    queryFn: async (): Promise<ClientRecord[]> => readClients(),
  });
}

export function useClientSnapshotsQuery() {
  return useQuery({
    queryKey: clientsKeys.snapshots,
    queryFn: async (): Promise<Record<string, ClientRecord>> => readSnapshots(),
  });
}

export function useSaveClientSnapshotMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (client: ClientRecord): Promise<void> => {
      const snapshots = readSnapshots();
      snapshots[client.id] = JSON.parse(JSON.stringify(client)) as ClientRecord;
      writeSnapshots(snapshots);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.snapshots });
    },
  });
}

export function useRestoreClientSnapshotMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clientId: string): Promise<void> => {
      const snapshots = readSnapshots();
      const snapshot = snapshots[clientId];
      if (!snapshot) return;
      const cloned = JSON.parse(JSON.stringify(snapshot)) as ClientRecord;
      const current = readClients();
      const exists = current.some((item) => item.id === clientId);
      const next = exists
        ? current.map((item) => (item.id === clientId ? cloned : item))
        : [cloned, ...current];
      writeClients(next);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}

function buildRecordFields(values: ClientFormValues) {
  const rawPhones: PhoneEntry[] = values.phones
    .map((item, index) => ({
      id: item.id || `ph-${Date.now()}-${index}`,
      country: item.country || '7',
      digits: item.digits,
      isPrimary: item.isPrimary,
    }))
    .filter((item) => item.digits.length > 0);

  const primaryPhoneIndex = Math.max(
    rawPhones.findIndex((item) => item.isPrimary),
    0,
  );
  const phones = rawPhones.map((item, index) => ({
    ...item,
    isPrimary: index === primaryPhoneIndex,
  }));
  const primaryPhone = phones[primaryPhoneIndex];

  const vehicles: VehicleEntry[] = values.includeVehicle
    ? values.vehicles
        .map((item, index) => {
          const carBrand = item.carBrand || undefined;
          const plateDigits = item.plateDigits || undefined;
          const plateCountry = plateDigits ? item.plateCountry || '7' : undefined;
          return {
            id: item.id || `veh-${Date.now()}-${index}`,
            carBrand,
            plateCountry,
            plateDigits,
          } satisfies VehicleEntry;
        })
        .filter((item) => Boolean(item.carBrand || item.plateDigits))
    : [];

  const firstVehicle = vehicles[0];
  const discount =
    values.includeExtra && values.discount.length > 0 ? Number(values.discount) : undefined;

  return {
    name: values.name,
    phones,
    phoneCountry: primaryPhone?.country ?? '7',
    phoneDigits: primaryPhone?.digits ?? '',
    vehicles,
    carBrand: firstVehicle?.carBrand,
    plateCountry: firstVehicle?.plateCountry,
    plateDigits: firstVehicle?.plateDigits,
    discount,
  };
}

export function useSetPrimaryPhoneMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      clientId,
      phoneId,
    }: {
      clientId: string;
      phoneId: string;
    }): Promise<void> => {
      const now = new Date().toISOString();
      const updated = readClients().map((item) => {
        if (item.id !== clientId) return item;
        const currentPhones = getClientPhones(item);
        const nextPhones = currentPhones.map((phone) => ({
          ...phone,
          isPrimary: phone.id === phoneId,
        }));
        const primary = nextPhones.find((phone) => phone.isPrimary) ?? nextPhones[0];
        return {
          ...item,
          phones: nextPhones,
          phoneCountry: primary?.country ?? item.phoneCountry,
          phoneDigits: primary?.digits ?? item.phoneDigits,
          updatedAt: now,
        };
      });
      writeClients(updated);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}

export function useCreateClientMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ClientFormValues): Promise<ClientRecord> => {
      const current = readClients();
      const duplicate = findDuplicateAmongPhones(current, values.phones);
      if (duplicate) {
        throw new Error(`DUPLICATE_CLIENT:${duplicate.id}`);
      }

      const now = new Date().toISOString();
      const visitDetails =
        values.includeExtra && values.visitDetails
          ? values.visitDetails
          : 'Первичный визит клиента.';

      const fields = buildRecordFields(values);
      const created: ClientRecord = {
        id: `cli-${Date.now()}`,
        ...fields,
        visits: [
          {
            id: `v-${Date.now()}`,
            date: now,
            vehicleId: fields.vehicles[0]?.id,
            details: visitDetails,
          },
        ],
        updatedAt: now,
      };
      writeClients([created, ...current]);
      const snapshots = readSnapshots();
      snapshots[created.id] = JSON.parse(JSON.stringify(created)) as ClientRecord;
      writeSnapshots(snapshots);
      return created;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
      void queryClient.invalidateQueries({ queryKey: clientsKeys.snapshots });
    },
  });
}

export function useUpdateClientMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id: string;
      values: ClientFormValues;
    }): Promise<ClientRecord> => {
      const current = readClients();
      const duplicate = findDuplicateAmongPhones(current, values.phones, id);
      if (duplicate) {
        throw new Error(`DUPLICATE_CLIENT:${duplicate.id}`);
      }

      let updatedRecord: ClientRecord | undefined;
      const updated = current.map((item) => {
        if (item.id !== id) return item;
        updatedRecord = {
          ...item,
          ...buildRecordFields(values),
          updatedAt: new Date().toISOString(),
        };
        return updatedRecord;
      });

      if (!updatedRecord) {
        throw new Error('CLIENT_NOT_FOUND');
      }

      writeClients(updated);
      return updatedRecord;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}

export function useAddVisitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      details,
      vehicleId,
    }: {
      id: string;
      details: string;
      vehicleId?: string;
    }): Promise<VisitEntry> => {
      const now = new Date().toISOString();
      const cleanDetails = stripNewlines(details).trim() || 'Плановый визит на СТО.';
      const entry: VisitEntry = {
        id: `v-${Date.now()}`,
        date: now,
        vehicleId,
        details: cleanDetails,
      };
      const updated = readClients().map((item) =>
        item.id === id
          ? {
              ...item,
              visits: [entry, ...item.visits],
              updatedAt: now,
            }
          : item,
      );
      writeClients(updated);
      return entry;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}

export function useUpdateVisitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      clientId,
      visitId,
      details,
    }: {
      clientId: string;
      visitId: string;
      details: string;
    }): Promise<void> => {
      const now = new Date().toISOString();
      const cleanDetails = stripNewlines(details).trim() || 'Плановый визит на СТО.';
      const updated = readClients().map((item) =>
        item.id === clientId
          ? {
              ...item,
              visits: item.visits.map((visit) =>
                visit.id === visitId
                  ? {
                      ...visit,
                      title: undefined,
                      details: cleanDetails,
                    }
                  : visit,
              ),
              updatedAt: now,
            }
          : item,
      );
      writeClients(updated);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}

export function useDeleteVisitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      clientId,
      visitId,
    }: {
      clientId: string;
      visitId: string;
    }): Promise<void> => {
      const now = new Date().toISOString();
      const updated = readClients().map((item) =>
        item.id === clientId
          ? {
              ...item,
              visits: item.visits.filter((visit) => visit.id !== visitId),
              updatedAt: now,
            }
          : item,
      );
      writeClients(updated);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}

export function useDeleteClientMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const updated = readClients().filter((item) => item.id !== id);
      writeClients(updated);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientsKeys.all });
    },
  });
}
