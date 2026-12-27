/**
 * Google Flights scraper — personal use only.
 *
 * Google Flights has no public API. The search page encodes the query as a protobuf in
 * the `tfs` URL parameter (the same format the open-source `fast-flights` library uses);
 * we build that URL, fetch the page and read the flights out of it. This is unofficial,
 * may break whenever Google changes the page, and Google may block or rate-limit it.
 */

// --- minimal protobuf writer -------------------------------------------------------
const enc = new TextEncoder();
function varint(n: number): number[] {
  const out: number[] = [];
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  out.push(n);
  return out;
}
const key = (field: number, wire: number) => varint((field << 3) | wire);
const fInt = (field: number, v: number) => [...key(field, 0), ...varint(v)];
const fBytes = (field: number, b: number[]) => [...key(field, 2), ...varint(b.length), ...b];
const fStr = (field: number, s: string) => fBytes(field, [...enc.encode(s)]);

export type Seat = 'economy' | 'premium' | 'business' | 'first';
export interface GoogleQuery {
  from: string;
  to: string;
  /** YYYY-MM-DD */
  date: string;
  /** optional return date for a round trip */
  returnDate?: string;
  adults: number;
  children: number;
  infants: number;
  /** 0 = non-stop only; undefined = any */
  maxStops?: number;
  seat?: Seat;
}

const SEAT = { economy: 1, premium: 2, business: 3, first: 4 } as const;

function leg(date: string, from: string, to: string, maxStops?: number) {
  return [
    ...fStr(2, date),
    ...(maxStops != null ? fInt(5, maxStops) : []),
    ...fBytes(13, fStr(2, from)),
    ...fBytes(14, fStr(2, to)),
  ];
}

/** protobuf `Info { repeated FlightData data = 3; repeated Passenger passengers = 8; Seat seat = 9; Trip trip = 19; }` */
export function buildTfs(q: GoogleQuery): string {
  const bytes: number[] = [...fBytes(3, leg(q.date, q.from, q.to, q.maxStops))];
  if (q.returnDate) bytes.push(...fBytes(3, leg(q.returnDate, q.to, q.from, q.maxStops)));
  const pax = [...Array(q.adults).fill(1), ...Array(q.children).fill(2), ...Array(q.infants).fill(4)];
  for (const p of pax) bytes.push(...fInt(8, p));
  bytes.push(...fInt(9, SEAT[q.seat ?? 'economy']));
  bytes.push(...fInt(19, q.returnDate ? 1 : 2));
  return Buffer.from(bytes).toString('base64');
}

export function googleUrl(q: GoogleQuery, lang = 'en') {
  const u = new URL('https://www.google.com/travel/flights');
  u.searchParams.set('tfs', buildTfs(q));
  u.searchParams.set('hl', lang);
  u.searchParams.set('curr', 'USD');
  return u.toString();
}

const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9',
  accept: 'text/html,application/xhtml+xml',
  // skip the EU consent interstitial
  cookie: 'CONSENT=YES+cb; SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmVuIAEaBgiA_LyaBg',
};

export async function fetchGooglePage(q: GoogleQuery): Promise<{ status: number; url: string; html: string }> {
  const res = await fetch(googleUrl(q), { headers: HEADERS, redirect: 'follow', cache: 'no-store' });
  return { status: res.status, url: res.url, html: await res.text() };
}
