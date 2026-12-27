import type { FlightProvider, FlightQuote, OneWayQuote } from '../types';

export interface TravelpayoutsOptions {
  token: string;
  /** partner marker, appended to booking links */
  marker?: string;
  currency?: string;
  /** injectable for tests and for framework caching (e.g. Next.js `next: { revalidate }`) */
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

interface TpTicket {
  price: number;
  transfers?: number;
  return_transfers?: number;
  departure_at?: string;
  return_at?: string;
  link?: string;
}

/**
 * Aviasales Data API (cached prices), endpoint v3/prices_for_dates.
 * Returns the cheapest cached round trip for one adult in the requested month,
 * or null when there is no cached fare — the caller then falls back to the estimate.
 */
export function travelpayoutsProvider(opts: TravelpayoutsOptions): FlightProvider {
  const f = opts.fetchImpl ?? fetch;
  const base = opts.baseUrl ?? 'https://api.travelpayouts.com';
  return {
    name: 'travelpayouts',
    async quote(origin, dest, params) {
      const month = `${params.year}-${String(params.month + 1).padStart(2, '0')}`;
      const q = new URLSearchParams({
        origin: origin.iata,
        destination: dest.iata,
        departure_at: month,
        return_at: month,
        one_way: 'false',
        direct: params.maxStops === 0 ? 'true' : 'false',
        sorting: 'price',
        currency: opts.currency ?? 'usd',
        limit: '30',
      });
      let res: Response;
      try {
        res = await f(`${base}/aviasales/v3/prices_for_dates?${q}`, { headers: { 'X-Access-Token': opts.token } });
      } catch {
        return null;
      }
      if (!res.ok) return null;
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: TpTicket[] } | null;
      const tickets = (body?.data ?? []).filter((t) => typeof t.price === 'number' && t.price > 0);
      const allowed = tickets
        .map((t) => ({ t, stops: Math.max(t.transfers ?? 0, t.return_transfers ?? 0) }))
        .filter((x) => x.stops <= params.maxStops)
        .sort((a, b) => a.t.price - b.t.price);
      const best = allowed[0];
      if (!best) return null;
      const quote: FlightQuote = {
        pricePerAdult: Math.round(best.t.price),
        stops: best.stops,
        source: 'travelpayouts',
        departDate: best.t.departure_at?.slice(0, 10),
        returnDate: best.t.return_at?.slice(0, 10),
      };
      if (best.t.link) {
        const url = new URL(best.t.link, 'https://www.aviasales.com');
        if (opts.marker) url.searchParams.set('marker', opts.marker);
        quote.bookingUrl = url.toString();
      }
      return quote;
    },

    async oneWay(fromIata, toIata, date, directOnly) {
      const q = new URLSearchParams({
        origin: fromIata,
        destination: toIata,
        departure_at: date,
        one_way: 'true',
        direct: directOnly ? 'true' : 'false',
        sorting: 'price',
        currency: opts.currency ?? 'usd',
        limit: '1',
      });
      let res: Response;
      try {
        res = await f(`${base}/aviasales/v3/prices_for_dates?${q}`, { headers: { 'X-Access-Token': opts.token } });
      } catch {
        return null;
      }
      if (!res.ok) return null;
      const body = (await res.json().catch(() => null)) as { data?: (TpTicket & { airline?: string; flight_number?: string | number; duration_to?: number; duration?: number })[] } | null;
      const t = (body?.data ?? []).filter((x) => typeof x.price === 'number' && x.price > 0 && (!directOnly || !x.transfers)).sort((a, b) => a.price - b.price)[0];
      if (!t) return null;
      const out: OneWayQuote = {
        price: Math.round(t.price),
        stops: t.transfers ?? 0,
        source: 'travelpayouts',
        departAt: t.departure_at,
        airline: t.airline,
        flightNumber: t.flight_number != null ? String(t.flight_number) : undefined,
        durationMin: t.duration_to ?? t.duration,
      };
      if (t.link) {
        const url = new URL(t.link, 'https://www.aviasales.com');
        if (opts.marker) url.searchParams.set('marker', opts.marker);
        out.bookingUrl = url.toString();
      }
      return out;
    },
  };
}
