export interface CountryFormatSpec {
  digit: string;
  code: string;
  label: string;
  placeholder: string;
  maxDigits: number;
  requiredDigits: number;
  groups: number[];
}

const COUNTRY_SPECS: Record<string, CountryFormatSpec> = {
  '1': {
    digit: '1',
    code: 'US',
    label: 'США / Канада',
    placeholder: '(555) 123-4567',
    maxDigits: 10,
    requiredDigits: 10,
    groups: [3, 3, 4],
  },
  '2': {
    digit: '2',
    code: 'EG',
    label: 'Африка (+2)',
    placeholder: '10 1234-5678',
    maxDigits: 10,
    requiredDigits: 9,
    groups: [2, 4, 4],
  },
  '3': {
    digit: '3',
    code: 'BY',
    label: 'Беларусь / ЕС (+3)',
    placeholder: '75 29 123-45-67',
    maxDigits: 11,
    requiredDigits: 9,
    groups: [2, 2, 3, 2, 2],
  },
  '4': {
    digit: '4',
    code: 'DE',
    label: 'Германия / ЕС (+4)',
    placeholder: '917 1234-5678',
    maxDigits: 11,
    requiredDigits: 9,
    groups: [3, 4, 4],
  },
  '5': {
    digit: '5',
    code: 'BR',
    label: 'Лат. Америка (+5)',
    placeholder: '11 91234-5678',
    maxDigits: 11,
    requiredDigits: 9,
    groups: [2, 5, 4],
  },
  '6': {
    digit: '6',
    code: 'TH',
    label: 'Азия / Океания (+6)',
    placeholder: '81 234-5678',
    maxDigits: 9,
    requiredDigits: 8,
    groups: [2, 3, 4],
  },
  '7': {
    digit: '7',
    code: 'RU',
    label: 'Россия / Казахстан',
    placeholder: '(999) 123-45-67',
    maxDigits: 10,
    requiredDigits: 10,
    groups: [3, 3, 2, 2],
  },
  '8': {
    digit: '8',
    code: 'JP',
    label: 'Вост. Азия (+8)',
    placeholder: '90-1234-5678',
    maxDigits: 10,
    requiredDigits: 9,
    groups: [2, 4, 4],
  },
  '9': {
    digit: '9',
    code: 'TR',
    label: 'Турция / Ближний Восток (+9)',
    placeholder: '0 532 123 45 67',
    maxDigits: 11,
    requiredDigits: 10,
    groups: [1, 3, 3, 2, 2],
  },
};

const DEFAULT_SPEC: CountryFormatSpec = COUNTRY_SPECS['7'] as CountryFormatSpec;

export const COUNTRY_SPECS_LIST: CountryFormatSpec[] = Object.values(COUNTRY_SPECS);

export function getCountrySpec(digit: string): CountryFormatSpec {
  return COUNTRY_SPECS[digit] ?? DEFAULT_SPEC;
}

export function extractDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function sanitizeCountryDigit(value: string): string {
  const digits = extractDigits(value).replace(/^0+/, '');
  return digits.slice(0, 1);
}

/**
 * Formats subscriber digits using the specific format of the leading country digit.
 */
export function formatSubscriberPhone(rawDigits: string, countryDigit: string): string {
  const spec = getCountrySpec(countryDigit);
  const digits = extractDigits(rawDigits).slice(0, spec.maxDigits);
  if (!digits) return '';

  if (spec.digit === '7') {
    const p1 = digits.slice(0, 3);
    const p2 = digits.slice(3, 6);
    const p3 = digits.slice(6, 8);
    const p4 = digits.slice(8, 10);
    if (digits.length <= 3) return `(${p1}`;
    if (digits.length <= 6) return `(${p1}) ${p2}`;
    if (digits.length <= 8) return `(${p1}) ${p2}-${p3}`;
    return `(${p1}) ${p2}-${p3}-${p4}`;
  }

  if (spec.digit === '1') {
    const p1 = digits.slice(0, 3);
    const p2 = digits.slice(3, 6);
    const p3 = digits.slice(6, 10);
    if (digits.length <= 3) return `(${p1}`;
    if (digits.length <= 6) return `(${p1}) ${p2}`;
    return `(${p1}) ${p2}-${p3}`;
  }

  const parts: string[] = [];
  let cursor = 0;
  for (const size of spec.groups) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + size));
    cursor += size;
  }

  if (spec.digit === '3' && parts.length > 2) {
    return `${parts[0]} ${parts[1]} ${parts.slice(2).join('-')}`;
  }
  if (spec.digit === '9') {
    return parts.join(' ');
  }
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts[0]} ${parts.slice(1).join('-')}`;
}

export function formatFullPhone(countryDigit: string, subscriberDigits: string): string {
  const cleanCountry = sanitizeCountryDigit(countryDigit) || '7';
  const cleanDigits = extractDigits(subscriberDigits);
  const formatted = formatSubscriberPhone(cleanDigits, cleanCountry);
  return formatted ? `+${cleanCountry} ${formatted}` : `+${cleanCountry}`;
}

export function normalizePhoneKey(countryDigit: string, subscriberDigits: string): string {
  const cleanCountry = sanitizeCountryDigit(countryDigit) || '7';
  const cleanDigits = extractDigits(subscriberDigits);
  return `${cleanCountry}${cleanDigits}`;
}

export function toTelHref(countryDigit: string, subscriberDigits: string): string {
  return `tel:+${normalizePhoneKey(countryDigit, subscriberDigits)}`;
}

/**
 * Formats car license plate digits cleanly by country digit:
 * - '7' (RU/KZ): 777-199 or 777 · 199
 * - '3' (BY/EU): 1234-7
 * - '1' (US): 123-4567
 */
export function formatPlateDigits(rawDigits: string, countryDigit = '7'): string {
  const digits = extractDigits(rawDigits).slice(0, 9);
  if (!digits) return '';

  if (countryDigit === '3') {
    if (digits.length <= 4) return digits;
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  if (countryDigit === '1') {
    if (digits.length <= 3) return digits;
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }

  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 6);
  const region = digits.slice(6, 9);

  if (digits.length <= 3) return p1;
  if (digits.length <= 6) return `${p1}-${p2}`;
  return `${p1}-${p2} · ${region}`;
}

export function formatFullPlate(plateCountryDigit: string, plateDigits: string): string {
  const cleanCountry = sanitizeCountryDigit(plateCountryDigit) || '7';
  const formatted = formatPlateDigits(plateDigits, cleanCountry);
  return formatted ? `${cleanCountry} · ${formatted}` : '';
}
