import { parseParams, suggest } from '@tripbudget/core';
import { provider } from '@/lib/provider';

async function run(raw: Record<string, unknown>) {
  const params = parseParams(raw);
  const result = await suggest(params, provider());
  return Response.json({ params, ...result });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return run(body && typeof body === 'object' ? body : {});
}

/** GET /api/suggest?budgetUsd=5000&interests=nature,food&passports=IL,RU */
export async function GET(req: Request) {
  return run(Object.fromEntries(new URL(req.url).searchParams));
}
