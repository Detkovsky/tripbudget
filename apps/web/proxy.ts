import { NextResponse, type NextRequest } from 'next/server';

// Sends "/" to /ru or /en by the browser's language.
export function proxy(req: NextRequest) {
  const lang = req.headers.get('accept-language') ?? '';
  const locale = /(^|,)\s*ru\b/i.test(lang) ? 'ru' : 'en';
  return NextResponse.redirect(new URL(`/${locale}`, req.url));
}

export const config = { matcher: ['/'] };
