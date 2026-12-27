import type { Destination, FlightProvider, FlightQuote, OneWayQuote, Origin, Region } from '../types';

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = Math.PI / 180;
  const x = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

const RESTRICTED_REGIONS: Region[] = ['eu', 'am', 'oc'];

interface End { lat: number; lon: number; iata?: string; region?: Region; remote?: number; restricted?: boolean; iso2?: string }

/** Rough route model from great-circle distance: connections and a round-trip fare for one adult. */
function route(a: End, b: End) {
  const km = distanceKm(a.lat, a.lon, b.lat, b.lon);
  const remote = Math.max(a.remote ?? 0, b.remote ?? 0);
  const sameCountry = !!a.iso2 && a.iso2 === b.iso2;
  const restricted =
    !sameCountry &&
    ((!!a.restricted && !!b.region && RESTRICTED_REGIONS.includes(b.region)) || (!!b.restricted && !!a.region && RESTRICTED_REGIONS.includes(a.region)));
  let stops = Math.max(remote, km < 4300 ? 0 : km < 9500 ? 1 : 2);
  if (restricted) stops = Math.max(stops, 1);
  let roundTrip = 90 + 0.075 * km + remote * 120;
  if (restricted) roundTrip *= 1.2;
  return { km, stops, roundTrip };
}

export function estimateFlight(origin: Origin, dest: Destination): FlightQuote {
  const r = route(origin, dest);
  return { pricePerAdult: Math.round(r.roundTrip), stops: r.stops, source: 'estimate' };
}

/** One way is usually a bit more than half a return fare. */
export function estimateOneWay(from: End, to: End): OneWayQuote {
  const r = route(from, to);
  return { price: Math.round(r.roundTrip * 0.6), stops: r.stops, source: 'estimate' };
}

export const estimateProvider: FlightProvider = {
  name: 'estimate',
  async quote(_o, _d, _p, estimate) {
    return estimate;
  },
};
