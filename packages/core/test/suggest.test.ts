import { describe, expect, it } from 'vitest';
import { DESTINATIONS, ORIGINS, bestPassport, findReturns, googleFlightsTfs, googleFlightsUrl, parseParams, parseReturnParams, suggest, travelpayoutsProvider, estimateFlight } from '../src';

const base = parseParams({ budgetUsd: 6000, days: 8, origin: 'tlv', month: 4, adults: 2, children: 2, interests: ['nature', 'architecture'] }, new Date(2026, 11, 27));
const d = (iso: string) => DESTINATIONS.find((x) => x.iso2 === iso)!;

describe('parseParams', () => {
  it('clamps and sanitises untrusted input', () => {
    const p = parseParams({ budgetUsd: '-5', adults: 99, origin: 'xxx', interests: 'nature,hack', passports: ['RU', 'ZZ'], visited: ['ge', 'bad1'] });
    expect(p.budgetUsd).toBe(100);
    expect(p.adults).toBe(12);
    expect(p.origin).toBe('tlv');
    expect(p.interests).toEqual(['nature']);
    expect(p.passports).toEqual(['RU']);
    expect(p.visited).toEqual(['GE']);
  });
  it('rolls the year forward for a month that already passed', () => {
    expect(parseParams({ month: 2 }, new Date(2026, 11, 27)).year).toBe(2027);
  });
});

describe('visa', () => {
  it('picks the easier passport for dual citizens', () => {
    expect(bestPassport(d('ID'), ['IL', 'RU'])).toEqual({ passport: 'RU', visa: 'eta' });
    expect(bestPassport(d('IT'), ['IL', 'RU'])).toEqual({ passport: 'IL', visa: 'free' });
  });
  it('drops destinations closed to the only passport', async () => {
    const r = await suggest({ ...base, passports: ['IL'], visaTolerance: 2, budgetUsd: 100000 });
    expect(r.fits.concat(r.overBudget).some((s) => s.destination.iso2 === 'MV')).toBe(false);
    expect(r.excluded.banned).toBeGreaterThan(0);
  });
});

describe('suggest', () => {
  it('keeps every result within budget and sorted by score', async () => {
    const r = await suggest(base);
    expect(r.fits.length).toBeGreaterThan(0);
    for (const s of r.fits) expect(s.totalUsd).toBeLessThanOrEqual(base.budgetUsd);
    const scores = r.fits.map((s) => s.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });
  it('hides visited countries when onlyNew is on, and counts them', async () => {
    const r = await suggest({ ...base, visited: ['GE', 'CY'], onlyNew: true });
    expect(r.fits.some((s) => ['GE', 'CY'].includes(s.destination.iso2))).toBe(false);
    expect(r.excluded.visited).toBe(2);
  });
  it('respects direct-only', async () => {
    const r = await suggest({ ...base, maxStops: 0, budgetUsd: 100000 });
    for (const s of [...r.fits, ...r.overBudget]) expect(s.flight.stops).toBe(0);
  });
  it('never labels a discounted connecting fare as direct', async () => {
    const r = await suggest({ ...base, maxStops: 2, budgetUsd: 100000 });
    for (const s of [...r.fits, ...r.overBudget]) if (s.cheaperWithStops) expect(s.flight.stops).toBeGreaterThan(0);
  });
  it('adds a connection from restricted origins to Europe', () => {
    const mow = ORIGINS.find((o) => o.id === 'mow')!;
    expect(estimateFlight(mow, d('IT')).stops).toBeGreaterThanOrEqual(1);
  });
});

describe('travelpayouts provider', () => {
  const fakeFetch = (data: unknown, ok = true) =>
    (async () => ({ ok, json: async () => data }) as Response) as unknown as typeof fetch;

  it('uses the cheapest fare within the stop limit and builds a marked link', async () => {
    const provider = travelpayoutsProvider({
      token: 't',
      marker: '12345',
      fetchImpl: fakeFetch({
        success: true,
        data: [
          { price: 150, transfers: 2, return_transfers: 1, link: '/search/A' },
          { price: 210, transfers: 0, return_transfers: 1, departure_at: '2027-05-03T08:00:00+03:00', return_at: '2027-05-11T10:00:00+02:00', link: '/search/TLV0305ROM1105?t=x' },
        ],
      }),
    });
    const r = await suggest({ ...base, budgetUsd: 100000 }, provider, [d('IT')]);
    const s = r.fits[0];
    expect(s.flight.source).toBe('travelpayouts');
    expect(s.flight.pricePerAdult).toBe(210);
    expect(s.flight.departDate).toBe('2027-05-03');
    expect(s.flight.bookingUrl).toContain('marker=12345');
    expect(r.priceSource).toBe('travelpayouts');
  });

  it('falls back to the estimate when the API has nothing or fails', async () => {
    const empty = travelpayoutsProvider({ token: 't', fetchImpl: fakeFetch({ data: [] }) });
    const down = travelpayoutsProvider({ token: 't', fetchImpl: fakeFetch({}, false) });
    for (const p of [empty, down]) {
      const r = await suggest({ ...base, budgetUsd: 100000 }, p, [d('IT')]);
      expect(r.fits[0].flight.source).toBe('estimate');
    }
  });
});

describe('flights-only mode', () => {
  it('counts airfare only', async () => {
    const r = await suggest({ ...base, mode: 'flights', budgetUsd: 100000 });
    for (const s of r.fits) {
      expect(s.localUsd).toBe(0);
      expect(s.totalUsd).toBe(s.flightsUsd);
    }
  });
});

describe('return flights', () => {
  const today = new Date(2026, 11, 27);
  it('never invents flights without a live fare source', async () => {
    const r = await findReturns(parseReturnParams({ to: 'tlv', date: '2027-03-10', adults: 2 }, today));
    expect(r).toEqual({ options: [], priceSource: 'unavailable' });
  });
  it('sanitises dates in the past', () => {
    expect(parseReturnParams({ date: '2020-01-01' }, today).date).toBe('2026-12-27');
  });
  it('uses live one-way fares when the provider has them', async () => {
    const provider = travelpayoutsProvider({
      token: 't',
      marker: '626420',
      fetchImpl: (async (url: string) => ({
        ok: true,
        json: async () => {
          const u = String(url);
          if (u.includes('origin=ROM')) return { data: [{ price: 99, transfers: 0, airline: 'LY', flight_number: 382, departure_at: '2027-03-10T11:20:00+01:00', link: '/search/ROM1003TLV1' }] };
          if (u.includes('origin=LIS')) return { data: [{ price: 80, transfers: 1 }] };
          if (u.includes('origin=ATH') || u.includes('origin=PFO')) return { data: [{ price: 120, transfers: 0 }] };
          return { data: [] };
        },
      })) as unknown as typeof fetch,
    });
    const r = await findReturns(parseReturnParams({ to: 'tlv', date: '2027-03-10' }, today), provider);
    const rome = r.options.find((o) => o.city.iata === 'ROM')!;
    expect(rome.quote).toMatchObject({ price: 99, source: 'travelpayouts', airline: 'LY', flightNumber: '382' });
    expect(rome.quote.bookingUrl).toContain('marker=626420');
    // only routes the API actually returned; the one-stop Lisbon fare is dropped by the direct filter; cheapest first
    expect(r.options.map((o) => o.city.iata)).toEqual(['ROM', 'PFO']);
    expect(r.priceSource).toBe('travelpayouts');
  });
});

describe('nearby dates', () => {
  it('falls back to the closest day within ±3 when the exact date is empty', async () => {
    const provider = travelpayoutsProvider({
      token: 't',
      fetchImpl: (async (url: string) => ({
        ok: true,
        json: async () => {
          const u = new URL(String(url));
          if (u.searchParams.get('origin') !== 'ATH') return { data: [] };
          if (u.searchParams.get('departure_at') === '2027-04-22') return { data: [] };
          return { data: [
            { price: 50, transfers: 0, departure_at: '2027-04-01T09:00:00+03:00' },
            { price: 90, transfers: 0, departure_at: '2027-04-24T09:00:00+03:00' },
            { price: 80, transfers: 0, departure_at: '2027-04-20T09:00:00+03:00' },
          ] };
        },
      })) as unknown as typeof fetch,
    });
    const q = await provider.oneWay!('ATH', 'TLV', '2027-04-22', true);
    expect(q).toMatchObject({ price: 80, date: '2027-04-20', dateShift: -2 });
  });
  it('checks a custom list of departure cities', async () => {
    const provider = travelpayoutsProvider({
      token: 't',
      fetchImpl: (async (url: string) => ({ ok: true, json: async () => (String(url).includes('origin=LCA') ? { data: [{ price: 40, transfers: 0, departure_at: '2027-04-22T06:00:00+03:00' }] } : { data: [] }) })) as unknown as typeof fetch,
    });
    const r = await findReturns(parseReturnParams({ to: 'tlv', date: '2027-04-22' }, new Date(2026, 11, 27)), provider, [
      { iata: 'LCA', city: { ru: 'Ларнака', en: 'Larnaca' }, country: { ru: 'Кипр', en: 'Cyprus' }, iso2: 'CY' },
      { iata: 'TLV', city: { ru: 'Тель-Авив', en: 'Tel Aviv' }, country: { ru: 'Израиль', en: 'Israel' }, iso2: 'IL' },
    ]);
    expect(r.options.map((o) => o.city.iata)).toEqual(['LCA']);
    expect(r.options[0].quote.dateShift).toBe(0);
  });
});

describe('google flights links', () => {
  it('encodes the search like the site does', () => {
    // same bytes the server-side recon request used, which Google accepted as ROM → TLV, 22 Apr, non-stop
    expect(googleFlightsTfs({ from: 'ROM', to: 'TLV', date: '2027-04-22', adults: 1, maxStops: 0 })).toBe('GhwSCjIwMjctMDQtMjIoAGoFEgNST01yBRIDVExWQAFIAZgBAg==');
    expect(googleFlightsUrl({ from: 'ROM', to: 'TLV', date: '2027-04-22', adults: 1 }, 'ru')).toMatch(/^https:\/\/www\.google\.com\/travel\/flights\?tfs=.+&hl=ru&curr=USD$/);
  });
});

describe('flights out of the home city', () => {
  it('asks for home → city when direction is from', async () => {
    const asked: string[] = [];
    const provider = travelpayoutsProvider({
      token: 't',
      fetchImpl: (async (url: string) => {
        const u = new URL(String(url));
        asked.push(`${u.searchParams.get('origin')}-${u.searchParams.get('destination')}`);
        return { ok: true, json: async () => ({ data: [{ price: 55, transfers: 0, departure_at: '2027-04-22T07:00:00+03:00' }] }) };
      }) as unknown as typeof fetch,
    });
    const r = await findReturns(parseReturnParams({ to: 'tlv', direction: 'from', date: '2027-04-22' }, new Date(2026, 11, 27)), provider, [
      { iata: 'LCA', city: { ru: 'Ларнака', en: 'Larnaca' }, country: { ru: 'Кипр', en: 'Cyprus' }, iso2: 'CY' },
    ]);
    expect(asked[0]).toBe('TLV-LCA');
    expect(r.options[0].city.iata).toBe('LCA');
  });
});

describe('round trips', () => {
  const today = new Date(2026, 11, 27);
  const fake = (prices: Record<string, number>) =>
    travelpayoutsProvider({
      token: 't',
      fetchImpl: (async (url: string) => {
        const u = new URL(String(url));
        const k = `${u.searchParams.get('origin')}-${u.searchParams.get('destination')}`;
        const day = u.searchParams.get('departure_at')!;
        return { ok: true, json: async () => (k in prices ? { data: [{ price: prices[k], transfers: 0, departure_at: `${day.length === 10 ? day : day + '-15'}T08:00:00+02:00` }] } : { data: [] }) };
      }) as unknown as typeof fetch,
    });
  const cities = [
    { iata: 'LCA', city: { ru: 'Ларнака', en: 'Larnaca' }, country: { ru: 'Кипр', en: 'Cyprus' }, iso2: 'CY' },
    { iata: 'ATH', city: { ru: 'Афины', en: 'Athens' }, country: { ru: 'Греция', en: 'Greece' }, iso2: 'GR' },
    { iata: 'ROM', city: { ru: 'Рим', en: 'Rome' }, country: { ru: 'Италия', en: 'Italy' }, iso2: 'IT' },
  ];
  it('pairs the cheapest direct flight out with the cheapest back and sums them', async () => {
    const p = parseReturnParams({ to: 'tlv', direction: 'both', date: '2027-04-15', returnDate: '2027-04-22', adults: 2 }, today);
    const r = await findReturns(p, fake({ 'TLV-LCA': 40, 'LCA-TLV': 45, 'TLV-ATH': 30, 'ATH-TLV': 90, 'TLV-ROM': 70 }), cities);
    // Rome has no flight back, so it is dropped
    expect(r.options.map((o) => [o.city.iata, o.totalUsd])).toEqual([['LCA', 170], ['ATH', 240]]);
    expect(r.options[0].back?.price).toBe(45);
  });
  it('defaults the return to a week later', () => {
    expect(parseReturnParams({ direction: 'both', date: '2027-04-15' }, today).returnDate).toBe('2027-04-22');
  });
});
