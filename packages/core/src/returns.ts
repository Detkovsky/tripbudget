import { CITIES, PLACES, findOrigin } from './data';
import { estimateOneWay } from './providers/estimate';
import { CHILD_FARE, INFANT_FARE, pool } from './suggest';
import type { FlightProvider, OneWayQuote, ReturnParams, ReturnResult } from './types';

const ORIGIN_COUNTRY: Record<string, string> = { tlv: 'IL', mow: 'RU', led: 'RU', lon: 'GB', ber: 'DE' };

/**
 * "How do I get back?" — cheapest one-way flights on a given date from every known
 * departure point to the traveller's home city, cheapest first.
 */
export async function findReturns(p: ReturnParams, provider?: FlightProvider): Promise<ReturnResult> {
  const home = findOrigin(p.to);
  if (!home) throw new Error(`Unknown return point: ${p.to}`);
  const homeEnd = { ...home, iso2: ORIGIN_COUNTRY[home.id], region: undefined };
  const party = p.adults + CHILD_FARE * p.children + INFANT_FARE * p.infants;
  const places = PLACES.filter((x) => x.iata !== home.iata && !(home.iata === 'MOW' && x.iata === 'LED') && !(home.iata === 'LED' && x.iata === 'MOW'));
  const sources = new Set<OneWayQuote['source']>();

  const options = await pool(places, 8, async (place) => {
    let quote: OneWayQuote | null = provider?.oneWay ? await provider.oneWay(place.iata, home.iata, p.date, p.directOnly) : null;
    if (!quote) {
      const est = estimateOneWay(place, homeEnd);
      if (p.directOnly && est.stops > 0) return null;
      quote = est;
    }
    if (p.directOnly && quote.stops > 0) return null;
    sources.add(quote.source);
    return {
      from: { iata: place.iata, city: CITIES[place.iata] ?? { ru: place.iata, en: place.iata }, country: place.country, iso2: place.iso2 },
      quote,
      totalUsd: Math.round(quote.price * party),
    };
  });

  return {
    options: options.filter((o): o is NonNullable<typeof o> => !!o).sort((a, b) => a.totalUsd - b.totalUsd),
    priceSource: sources.size > 1 ? 'mixed' : sources.has('travelpayouts') ? 'travelpayouts' : 'estimate',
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
