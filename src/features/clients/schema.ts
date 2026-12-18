import { z } from 'zod';
import { stripNewlines } from '@/components/ui/textarea';
import { extractDigits, getCountrySpec, sanitizeCountryDigit } from '@/lib/formatters';

export interface VisitEntry {
  id: string;
  date: string;
  vehicleId?: string;
  title?: string;
  details: string;
}

export interface PhoneEntry {
  id: string;
  country: string;
  digits: string;
  isPrimary?: boolean;
}

export interface VehicleEntry {
  id: string;
  carBrand?: string;
  plateCountry?: string;
  plateDigits?: string;
}

export function getVisitFullText(visit: Pick<VisitEntry, 'title' | 'details'>): string {
  const customTitle = visit.title?.trim();
  const cleanDetails = stripNewlines(visit.details).trim();

  if (customTitle && cleanDetails) {
    if (cleanDetails.startsWith(customTitle)) return cleanDetails;
    const separator = /[.!?]$/.test(customTitle) ? ' ' : '. ';
    return `${customTitle}${separator}${cleanDetails}`;
  }

  return customTitle || cleanDetails || 'Визит на СТО';
}

export function getVisitHeading(visit: Pick<VisitEntry, 'title' | 'details'>): string {
  const fullText = getVisitFullText(visit);
  const firstSentence = fullText.split(/(?<=[.!?])\s+/)[0] ?? fullText;
  return firstSentence;
}

export function getClientPhones(
  client: Pick<ClientRecord, 'phones' | 'phoneCountry' | 'phoneDigits'>,
): PhoneEntry[] {
  if (Array.isArray(client.phones) && client.phones.length > 0) {
    const cleaned = client.phones
      .map((item, index) => ({
        id: item.id || `ph-${index + 1}`,
        country: sanitizeCountryDigit(item.country || '7') || '7',
        digits: extractDigits(item.digits || ''),
        isPrimary: Boolean(item.isPrimary),
      }))
      .filter((item) => item.digits.length > 0);

    if (cleaned.length > 0) {
      const primaryIdx = Math.max(
        cleaned.findIndex((item) => item.isPrimary),
        0,
      );
      return cleaned.map((item, idx) => ({
        ...item,
        isPrimary: idx === primaryIdx,
      }));
    }
  }

  return [
    {
      id: 'ph-1',
      country: sanitizeCountryDigit(client.phoneCountry || '7') || '7',
      digits: extractDigits(client.phoneDigits || ''),
      isPrimary: true,
    },
  ];
}

export function getPrimaryPhone(
  client: Pick<ClientRecord, 'phones' | 'phoneCountry' | 'phoneDigits'>,
): PhoneEntry {
  const phones = getClientPhones(client);
  return (
    phones.find((item) => item.isPrimary) ??
    phones[0] ?? {
      id: 'ph-1',
      country: client.phoneCountry || '7',
      digits: client.phoneDigits || '',
      isPrimary: true,
    }
  );
}

export function getClientVehicles(
  client: Pick<ClientRecord, 'vehicles' | 'carBrand' | 'plateCountry' | 'plateDigits'>,
): VehicleEntry[] {
  if (Array.isArray(client.vehicles)) {
    return client.vehicles
      .map((item, index) => {
        const carBrand = item.carBrand?.trim() || undefined;
        const plateDigits = item.plateDigits ? extractDigits(item.plateDigits) : undefined;
        const plateCountry = plateDigits
          ? sanitizeCountryDigit(item.plateCountry ?? '7') || '7'
          : undefined;
        return {
          id: item.id || `veh-${index + 1}`,
          carBrand,
          plateCountry,
          plateDigits,
        } satisfies VehicleEntry;
      })
      .filter((item) => Boolean(item.carBrand || item.plateDigits));
  }

  const legacyBrand = client.carBrand?.trim() || undefined;
  const legacyPlate = client.plateDigits ? extractDigits(client.plateDigits) : undefined;
  if (!legacyBrand && !legacyPlate) return [];

  return [
    {
      id: 'veh-1',
      carBrand: legacyBrand,
      plateCountry: legacyPlate
        ? sanitizeCountryDigit(client.plateCountry ?? '7') || '7'
        : undefined,
      plateDigits: legacyPlate,
    },
  ];
}

export function getVehicleVisits(
  client: Pick<ClientRecord, 'visits' | 'vehicles' | 'carBrand' | 'plateCountry' | 'plateDigits'>,
  vehicleId?: string,
): VisitEntry[] {
  const vehicles = getClientVehicles(client);
  const sorted = [...client.visits].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  if (vehicles.length === 0 || !vehicleId) {
    return sorted;
  }
  const knownIds = new Set(vehicles.map((item) => item.id));
  const isFirstVehicle = vehicles[0]?.id === vehicleId;
  return sorted.filter((visit) => {
    if (visit.vehicleId === vehicleId) return true;
    return isFirstVehicle && (!visit.vehicleId || !knownIds.has(visit.vehicleId));
  });
}

const phoneFormItemSchema = z.object({
  id: z.string(),
  country: z.string().transform((val) => sanitizeCountryDigit(val)),
  digits: z.string().transform((val) => extractDigits(val)),
  isPrimary: z.boolean(),
});

const vehicleFormItemSchema = z.object({
  id: z.string(),
  carBrand: z.string().trim(),
  plateCountry: z.string().transform((val) => sanitizeCountryDigit(val)),
  plateDigits: z.string().transform((val) => extractDigits(val)),
});

export const clientFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Введите имя клиента (от 2 символов)'),
    phones: z.array(phoneFormItemSchema).min(1, 'Укажите хотя бы один номер телефона'),
    includeVehicle: z.boolean(),
    vehicles: z.array(vehicleFormItemSchema),
    includeExtra: z.boolean(),
    discount: z.string().trim(),
    visitDetails: z.string().transform((val) => stripNewlines(val).trim()),
  })
  .superRefine((data, ctx) => {
    data.phones.forEach((phone, index) => {
      if (!/^[1-9]$/.test(phone.country)) {
        ctx.addIssue({
          code: 'custom',
          path: ['phones', index, 'country'],
          message: 'Укажите 1 цифру кода страны (1–9)',
        });
      }

      const spec = getCountrySpec(phone.country);
      if (phone.digits.length < spec.requiredDigits || phone.digits.length > spec.maxDigits) {
        ctx.addIssue({
          code: 'custom',
          path: ['phones', index, 'digits'],
          message:
            spec.requiredDigits === spec.maxDigits
              ? `Для кода +${spec.digit} (${spec.code}) нужно ${spec.requiredDigits} цифр`
              : `Для кода +${spec.digit} (${spec.code}) нужно ${spec.requiredDigits}–${spec.maxDigits} цифр`,
        });
      }
    });

    if (data.includeVehicle) {
      if (data.vehicles.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['vehicles'],
          message: 'Добавьте хотя бы один автомобиль',
        });
      }

      data.vehicles.forEach((vehicle, index) => {
        const hasBrand = vehicle.carBrand.length > 0;
        const hasPlate = vehicle.plateDigits.length > 0;

        if (!hasBrand && !hasPlate) {
          ctx.addIssue({
            code: 'custom',
            path: ['vehicles', index, 'carBrand'],
            message: 'Укажите марку машины или госномер',
          });
        }

        if (hasPlate) {
          if (!/^[1-9]$/.test(vehicle.plateCountry)) {
            ctx.addIssue({
              code: 'custom',
              path: ['vehicles', index, 'plateCountry'],
              message: 'Укажите 1 цифру страны для госномера',
            });
          }
          if (vehicle.plateDigits.length < 3 || vehicle.plateDigits.length > 9) {
            ctx.addIssue({
              code: 'custom',
              path: ['vehicles', index, 'plateDigits'],
              message: 'Госномер должен содержать от 3 до 9 цифр',
            });
          }
        }
      });
    }

    if (data.includeExtra && data.discount.length > 0) {
      const num = Number(data.discount);
      if (Number.isNaN(num) || num < 0 || num > 50) {
        ctx.addIssue({
          code: 'custom',
          path: ['discount'],
          message: 'Скидка от 0 до 50%',
        });
      }
    }
  });

export type ClientFormInput = z.input<typeof clientFormSchema>;
export type ClientFormValues = z.output<typeof clientFormSchema>;

export interface ClientRecord {
  id: string;
  name: string;
  phones?: PhoneEntry[];
  phoneCountry: string;
  phoneDigits: string;
  vehicles?: VehicleEntry[];
  carBrand?: string;
  plateCountry?: string;
  plateDigits?: string;
  discount?: number;
  visits: VisitEntry[];
  updatedAt: string;
}
