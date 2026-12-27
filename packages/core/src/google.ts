/**
 * Deep links into Google Flights.
 *
 * Google Flights has no public API and blocks automated requests from servers, so we
 * don't scrape it. Instead we build the same search URL the site uses — the query is a
 * protobuf in the `tfs` parameter — and let the user open it in their own browser.
 */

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

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(bytes: number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b = 0, c = 0] = bytes.slice(i, i + 3);
    const n = (a << 16) | (b << 8) | c;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
  }
  return out;
}

export interface GoogleFlightsQuery {
  from: string;
  to: string;
  /** YYYY-MM-DD */
  date: string;
  returnDate?: string;
  adults: number;
  children?: number;
  infants?: number;
  /** 0 = non-stop only */
  maxStops?: number;
}

function leg(date: string, from: string, to: string, maxStops?: number) {
  return [...fStr(2, date), ...(maxStops != null ? fInt(5, maxStops) : []), ...fBytes(13, fStr(2, from)), ...fBytes(14, fStr(2, to))];
}

/** protobuf `Info { repeated FlightData data = 3; repeated Passenger passengers = 8; Seat seat = 9; Trip trip = 19 }` */
export function googleFlightsTfs(q: GoogleFlightsQuery): string {
  const bytes = [...fBytes(3, leg(q.date, q.from, q.to, q.maxStops))];
  if (q.returnDate) bytes.push(...fBytes(3, leg(q.returnDate, q.to, q.from, q.maxStops)));
  const pax = [...Array(Math.max(1, q.adults)).fill(1), ...Array(q.children ?? 0).fill(2), ...Array(q.infants ?? 0).fill(4)];
  for (const p of pax) bytes.push(...fInt(8, p));
  bytes.push(...fInt(9, 1)); // economy
  bytes.push(...fInt(19, q.returnDate ? 1 : 2)); // round trip / one way
  return base64(bytes);
}

export function googleFlightsUrl(q: GoogleFlightsQuery, lang: string = 'en'): string {
  return `https://www.google.com/travel/flights?tfs=${encodeURIComponent(googleFlightsTfs(q))}&hl=${lang}&curr=USD`;
}
