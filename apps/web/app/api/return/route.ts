import { findReturns, parseReturnParams } from '@tripbudget/core';
import { provider } from '@/lib/provider';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const params = parseReturnParams(body && typeof body === 'object' ? body : {});
  const result = await findReturns(params, provider());
  return Response.json({ params, ...result });
}
