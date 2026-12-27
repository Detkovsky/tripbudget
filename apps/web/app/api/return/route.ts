import { findReturns, parseReturnParams } from '@tripbudget/core';
import { provider } from '@/lib/provider';

async function run(raw: Record<string, unknown>) {
  const params = parseReturnParams(raw);
  const result = await findReturns(params, provider());
  return Response.json({ params, ...result });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return run(body && typeof body === 'object' ? body : {});
}

/** GET /api/return?to=tlv&date=2027-03-10&adults=2 — handy for sharing and checks */
export async function GET(req: Request) {
  return run(Object.fromEntries(new URL(req.url).searchParams));
}
