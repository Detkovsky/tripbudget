import { CITIES, PLACES, findOrigin } from './data';
import { CHILD_FARE, INFANT_FARE, pool } from './suggest';
import type { DepartureCity, FlightProvider, ReturnParams, ReturnResult } from './types';

/**
 * "How do I get back?" — cheapest one-way flights on a given date from every known
 * departure point to the traveller's home city, cheapest first.
 *
 * Only real fares are listed. A distance estimate can't tell whether a route is flown at
 * all (e.g. there are no flights from Amman or Cairo to Tel Aviv), so without a live
 * provider the result is empty and marked 'unavailable'.
 */
export const DEFAULT_DEPARTURES: DepartureCity[] = PLACES.map((x) => ({ iata: x.iata, city: CITIES[x.iata] ?? { ru: x.iata, en: x.iata }, country: x.country, iso2: x.iso2 }));

/**
 * @param departures cities to check; pass the full list of cities with direct routes to
 * the home city when available, otherwise the built-in destinations are used
 */
export async function findReturns(p: ReturnParams, provider?: FlightProvider, departures: DepartureCity[] = DEFAULT_DEPARTURES): Promise<ReturnResult> {
  const home = findOrigin(p.to);
  if (!home) throw new Error(`Unknown return point: ${p.to}`);
  if (!provider?.oneWay) return { options: [], priceSource: 'unavailable' };
  const oneWay = provider.oneWay.bind(provider);
  const party = p.adults + CHILD_FARE * p.children + INFANT_FARE * p.infants;
  const seen = new Set<string>();
  const places = departures.filter((x) => x.iata !== home.iata && !seen.has(x.iata) && (seen.add(x.iata), true));

  const options = await pool(places, 8, async (place) => {
    const quote = await oneWay(place.iata, home.iata, p.date, p.directOnly);
    if (!quote || (p.directOnly && quote.stops > 0)) return null;
    return {
      from: place,
      quote,
      totalUsd: Math.round(quote.price * party),
    };
  });

  return {
    options: options.filter((o): o is NonNullable<typeof o> => !!o).sort((a, b) => a.totalUsd - b.totalUsd),
    priceSource: 'travelpayouts',
  };
}

export function parseReturnParams(raw: Record<string, unknown>, today = new Date()): ReturnParams {
  const int = (v: unknown, min: number, max: number, def: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) && raw.date >= todayStr ? raw.date : todayStr;
  const to = String(raw.to ?? 'tlv');
  return {
    to: findOrigin(to) ? to : 'tlv',
    date,
    directOnly: raw.directOnly === undefined ? true : raw.directOnly === true || raw.directOnly === 'true',
    adults: int(raw.adults, 1, 12, 1),
    children: int(raw.children, 0, 12, 0),
    infants: int(raw.infants, 0, 6, 0),
  };
}
