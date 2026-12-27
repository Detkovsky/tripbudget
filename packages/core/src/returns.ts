import { CITIES, PLACES, findOrigin } from './data';
import { CHILD_FARE, INFANT_FARE, pool } from './suggest';
import type { DepartureCity, FlightProvider, ReturnParams, ReturnResult } from './types';

/**
 * One-way flights on a date between the home city and every other city, cheapest first:
 * into the home city ("how do I get back?") or out of it ("where can I fly direct?").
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
    const legOk = (q: Awaited<ReturnType<typeof oneWay>>) => !!q && !(p.directOnly && q.stops > 0);
    if (p.direction === 'both') {
      const quote = await oneWay(home.iata, place.iata, p.date, p.directOnly);
      if (!legOk(quote)) return null;
      const back = await oneWay(place.iata, home.iata, p.returnDate ?? p.date, p.directOnly);
      if (!legOk(back)) return null;
      // a nearby-date fallback must not put the return before the outbound flight
      if (quote!.date && back!.date && back!.date < quote!.date) return null;
      return { city: place, quote: quote!, back: back!, totalUsd: Math.round((quote!.price + back!.price) * party) };
    }
    const quote = p.direction === 'from' ? await oneWay(home.iata, place.iata, p.date, p.directOnly) : await oneWay(place.iata, home.iata, p.date, p.directOnly);
    if (!quote || !legOk(quote)) return null;
    return {
      city: place,
      quote,
      totalUsd: Math.round(quote.price * party),
    };
  });

  return {
    options: options.filter((o): o is NonNullable<typeof o> => !!o).sort((a, b) => a.totalUsd - b.totalUsd),
    priceSource: 'travelpayouts',
  };
}

const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

export function parseReturnParams(raw: Record<string, unknown>, today = new Date()): ReturnParams {
  const int = (v: unknown, min: number, max: number, def: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) && raw.date >= todayStr ? raw.date : todayStr;
  const to = String(raw.to ?? 'tlv');
  const ret = typeof raw.returnDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.returnDate) ? raw.returnDate : undefined;
  const returnDate = ret && ret >= date ? ret : raw.direction === 'both' ? addDays(date, 7) : undefined;
  return {
    to: findOrigin(to) ? to : 'tlv',
    direction: raw.direction === 'from' || raw.direction === 'both' ? raw.direction : 'to',
    date,
    returnDate,
    directOnly: raw.directOnly === undefined ? true : raw.directOnly === true || raw.directOnly === 'true',
    adults: int(raw.adults, 1, 12, 1),
    children: int(raw.children, 0, 12, 0),
    infants: int(raw.infants, 0, 6, 0),
  };
}
