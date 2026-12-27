import { ORIGINS } from './data';
import { INTERESTS, PASSPORTS, type Interest, type Passport, type SearchParams } from './types';

const int = (v: unknown, min: number, max: number, def: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

/** Turns untrusted input (query string, JSON body) into valid SearchParams. Never throws. */
export function parseParams(raw: Record<string, unknown>, today = new Date()): SearchParams {
  const arr = (v: unknown) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split(',') : []).map(String);
  const month = int(raw.month, 0, 11, (today.getMonth() + 1) % 12);
  const defaultYear = month < today.getMonth() ? today.getFullYear() + 1 : today.getFullYear();
  const interests = arr(raw.interests).filter((x): x is Interest => (INTERESTS as readonly string[]).includes(x));
  const passports = arr(raw.passports).filter((x): x is Passport => (PASSPORTS as readonly string[]).includes(x));
  const origin = String(raw.origin ?? 'tlv');
  return {
    mode: raw.mode === 'flights' ? 'flights' : 'trip',
    budgetUsd: int(raw.budgetUsd, 100, 1_000_000, 5000),
    days: int(raw.days, 1, 60, 8),
    origin: ORIGINS.some((o) => o.id === origin) ? origin : 'tlv',
    month,
    year: int(raw.year, today.getFullYear(), today.getFullYear() + 2, defaultYear),
    adults: int(raw.adults, 1, 12, 2),
    children: int(raw.children, 0, 12, 0),
    infants: int(raw.infants, 0, 6, 0),
    interests: [...new Set(interests)],
    maxStops: int(raw.maxStops, 0, 2, 1) as 0 | 1 | 2,
    passports: passports.length ? [...new Set(passports)] : ['IL'],
    visaTolerance: int(raw.visaTolerance, 0, 2, 1) as 0 | 1 | 2,
    visited: [...new Set(arr(raw.visited).map((c) => c.toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c)))],
    onlyNew: raw.onlyNew === undefined ? true : raw.onlyNew === true || raw.onlyNew === 'true' || raw.onlyNew === '1',
  };
}
