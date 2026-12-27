import { findOrigin, findReturns, parseReturnParams } from '@tripbudget/core';
import { airlineName, citiesFor } from '@/lib/directory';
import { provider } from '@/lib/provider';

export const maxDuration = 60;

async function run(raw: Record<string, unknown>) {
  const params = parseReturnParams(raw);
  const home = findOrigin(params.to)!;
  const departures = await citiesFor(home.iata, params.direction, params.directOnly);
  const result = await findReturns(params, provider(), departures);
  for (const o of result.options) o.airlineName = await airlineName(o.quote.airline);
  return Response.json({ params, checked: departures.length, ...result });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return run(body && typeof body === 'object' ? body : {});
}

/** GET /api/return?to=tlv&date=2027-03-10&adults=2 — handy for sharing and checks */
export async function GET(req: Request) {
  return run(Object.fromEntries(new URL(req.url).searchParams));
}
