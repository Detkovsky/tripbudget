import { estimateProvider, travelpayoutsProvider, type FlightProvider } from '@tripbudget/core';

// Cached Aviasales fares change slowly; cache each request for 6 hours.
const cachedFetch: typeof fetch = (input, init) => fetch(input, { ...init, next: { revalidate: 21600 } } as RequestInit);

/** Travelpayouts when a token is configured, otherwise distance-based estimates. */
export function provider(): FlightProvider {
  const token = process.env.TRAVELPAYOUTS_TOKEN;
  if (!token) return estimateProvider;
  return travelpayoutsProvider({ token, marker: process.env.TRAVELPAYOUTS_MARKER, fetchImpl: cachedFetch });
}
