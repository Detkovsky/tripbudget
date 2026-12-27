import { parseParams, suggest } from '@tripbudget/core';
import { provider } from '@/lib/provider';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const params = parseParams(body && typeof body === 'object' ? body : {});
  const result = await suggest(params, provider());
  return Response.json({ params, ...result });
}
