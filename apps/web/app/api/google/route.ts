import { fetchGooglePage, googleUrl, type GoogleQuery } from '@/lib/google';

export const maxDuration = 30;

function query(sp: URLSearchParams): GoogleQuery | null {
  const iata = (v: string | null) => (v && /^[A-Z]{3}$/i.test(v) ? v.toUpperCase() : null);
  const date = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  const n = (v: string | null, d: number, max: number) => Math.min(max, Math.max(0, Number.isFinite(Number(v)) && v !== null ? Math.round(Number(v)) : d));
  const from = iata(sp.get('from'));
  const to = iata(sp.get('to'));
  const d = date(sp.get('date'));
  if (!from || !to || !d) return null;
  return {
    from,
    to,
    date: d,
    returnDate: date(sp.get('return')),
    adults: Math.max(1, n(sp.get('adults'), 1, 9)),
    children: n(sp.get('children'), 0, 8),
    infants: n(sp.get('infants'), 0, 4),
    maxStops: sp.get('direct') === '1' ? 0 : undefined,
  };
}

/** Recon: what does Google send back to this server? */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = query(sp);
  if (!q) return Response.json({ error: 'from, to (IATA) and date (YYYY-MM-DD) are required' }, { status: 400 });
  const page = await fetchGooglePage(q);
  const html = page.html;
  const probe = (re: RegExp) => (html.match(re) ?? []).length;
  return Response.json({
    request: googleUrl(q),
    status: page.status,
    finalUrl: page.url,
    length: html.length,
    title: html.match(/<title>([^<]*)<\/title>/)?.[1],
    consent: /consent\.google|before you continue/i.test(html),
    captcha: /unusual traffic|recaptcha/i.test(html),
    dollarPrices: probe(/\$\d[\d,]*/g),
    listItems: probe(/<li[\s>]/g),
    ariaFlights: (html.match(/aria-label="[^"]*(?:flight|Leaves)[^"]{0,300}"/gi) ?? []).slice(0, 5),
    dataCallbacks: probe(/AF_initDataCallback/g),
    find: sp.get('find')
      ? [...html.matchAll(new RegExp(sp.get('find')!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))].slice(0, 6).map((m) => html.slice(Math.max(0, m.index! - 300), m.index! + 500))
      : undefined,
    callbacks: sp.get('cb') === '1' ? [...html.matchAll(/AF_initDataCallback\(\{key: '([^']+)'[^]{0,80}?data:([^]{0,200})/g)].map((m) => `${m[1]} :: ${m[2]}`) : undefined,
    words: ['Wizz', 'El Al', 'ITA', 'Nonstop', 'Rome', 'Tel Aviv', 'FCO', 'unusual traffic', 'g-recaptcha'].map((w) => [w, html.split(w).length - 1]),
  });
}
