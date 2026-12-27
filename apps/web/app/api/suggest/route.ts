import { estimateProvider, parseParams, suggest, travelpayoutsProvider, type FlightProvider } from '@tripbudget/core';

// Cached Aviasales fares change slowly; cache each origin/destination/month for 6 hours.
const cachedFetch: typeof fetch = (input, init) => fetch(input, { ...init, next: { revalidate: 21600 } } as RequestInit);

function provider(): FlightProvider {
  const token = process.env.TRAVELPAYOUTS_TOKEN;
  if (!token) return estimateProvider;
  return travelpayoutsProvider({ token, marker: process.env.TRAVELPAYOUTS_MARKER, fetchImpl: cachedFetch });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const params = parseParams(body && typeof body === 'object' ? body : {});
  const result = await suggest(params, provider());
  return Response.json({ params, ...result });
}
