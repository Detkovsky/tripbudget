import type { Destination, FlightProvider, FlightQuote, Origin } from '../types';

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = Math.PI / 180;
  const x = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

const RESTRICTED_REGIONS = ['eu', 'am', 'oc'];

/** Rough round-trip fare for one adult, from great-circle distance. Used offline and as a fallback. */
export function estimateFlight(origin: Origin, dest: Destination): FlightQuote {
  const km = distanceKm(origin.lat, origin.lon, dest.lat, dest.lon);
  const restricted = !!origin.restricted && RESTRICTED_REGIONS.includes(dest.region);
  let stops = Math.max(dest.remote, km < 4300 ? 0 : km < 9500 ? 1 : 2);
  if (restricted) stops = Math.max(stops, 1);
  let price = 90 + 0.075 * km + dest.remote * 120;
  if (restricted) price *= 1.2;
  return { pricePerAdult: Math.round(price), stops, source: 'estimate' };
}

export const estimateProvider: FlightProvider = {
  name: 'estimate',
  async quote(_o, _d, _p, estimate) {
    return estimate;
  },
};
