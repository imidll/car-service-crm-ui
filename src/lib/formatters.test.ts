import { describe, expect, it } from 'vitest';
import {
  formatFullPhone,
  formatFullPlate,
  formatPlateDigits,
  formatSubscriberPhone,
  sanitizeCountryDigit,
  toTelHref,
} from '@/lib/formatters';

describe('formatters', () => {
  it('formats phone differently depending on the country digit', () => {
    expect(sanitizeCountryDigit('+7')).toBe('7');
    expect(sanitizeCountryDigit('03')).toBe('3');
    expect(formatSubscriberPhone('9164821930', '7')).toBe('(916) 482-19-30');
    expect(formatSubscriberPhone('4155550192', '1')).toBe('(415) 555-0192');
    expect(formatSubscriberPhone('75297742815', '3')).toBe('75 29 774-28-15');
    expect(formatFullPhone('7', '9164821930')).toBe('+7 (916) 482-19-30');
    expect(toTelHref('1', '4155550192')).toBe('tel:+14155550192');
  });

  it('strips non-digits and formats license plate digits by country', () => {
    expect(formatPlateDigits('777199', '7')).toBe('777-199');
    expect(formatPlateDigits('12345678', '7')).toBe('123-456 · 78');
    expect(formatPlateDigits('48127', '3')).toBe('4812-7');
    expect(formatFullPlate('7', 'a777bc199')).toBe('7 · 777-199');
  });
});
