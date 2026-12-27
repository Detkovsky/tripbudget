import { DEFAULT_DEPARTURES, type DepartureCity, type FlightDirection, type Localized } from '@tripbudget/core';

/**
 * Travelpayouts reference data (routes, airports, cities, countries, airlines), used to
 * find every city with a direct flight to the home city. The files are large, so they
 * are kept in memory per server instance for a day instead of in the fetch cache.
 */
const BASE = 'https://api.travelpayouts.com/data';
const TTL = 24 * 3600 * 1000;

interface Route { departure_airport_iata: string; arrival_airport_iata: string; transfers: number; airline_iata?: string }
interface Airport { code: string; city_code: string; country_code: string; iata_type?: string; flightable?: boolean }
interface Named { code: string; name: string | null; country_code?: string; name_translations?: { en?: string } }

interface Directory {
  routes: Route[];
  airportCity: Map<string, string>;
  cityCountry: Map<string, string>;
  cityNames: Map<string, Localized>;
  countryNames: Map<string, Localized>;
  airlines: Map<string, string>;
}

let cache: { at: number; dir: Promise<Directory> } | null = null;

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

const names = (ru: Named[], en: Named[]) => {
  const out = new Map<string, Localized>();
  const enMap = new Map(en.map((x) => [x.code, x.name_translations?.en || x.name || x.code]));
  for (const x of ru) out.set(x.code, { ru: x.name || enMap.get(x.code) || x.code, en: enMap.get(x.code) || x.name || x.code });
  for (const [code, n] of enMap) if (!out.has(code)) out.set(code, { ru: n, en: n });
  return out;
};

async function load(): Promise<Directory> {
  const [routes, airports, citiesRu, citiesEn, countriesRu, countriesEn, airlines] = await Promise.all([
    getJson<Route[]>('routes.json'),
    getJson<Airport[]>('en/airports.json'),
    getJson<Named[]>('ru/cities.json'),
    getJson<Named[]>('en/cities.json'),
    getJson<Named[]>('ru/countries.json'),
    getJson<Named[]>('en/countries.json'),
    getJson<Named[]>('en/airlines.json'),
  ]);
  return {
    routes,
    airportCity: new Map(airports.filter((a) => a.city_code).map((a) => [a.code, a.city_code])),
    cityCountry: new Map(citiesEn.filter((c) => c.country_code).map((c) => [c.code, c.country_code!])),
    cityNames: names(citiesRu, citiesEn),
    countryNames: names(countriesRu, countriesEn),
    airlines: new Map(airlines.map((a) => [a.code, a.name_translations?.en || a.name || a.code])),
  };
}

function directory(): Promise<Directory> {
  if (!cache || Date.now() - cache.at > TTL) {
    const dir = load();
    cache = { at: Date.now(), dir };
    dir.catch(() => (cache = null));
  }
  return cache.dir;
}

/** Every city with a scheduled non-stop route into ('to') or out of ('from') `homeCity` (IATA city code). */
export async function directCities(homeCity: string, direction: FlightDirection): Promise<DepartureCity[] | null> {
  if (direction === 'both') {
    // cities with non-stop flights both ways
    const [out, back] = await Promise.all([directCities(homeCity, 'from'), directCities(homeCity, 'to')]);
    if (!out || !back) return out ?? back;
    const backCodes = new Set(back.map((c) => c.iata));
    return out.filter((c) => backCodes.has(c.iata));
  }
  try {
    const d = await directory();
    const cityOf = (airport: string) => d.airportCity.get(airport) ?? airport;
    const codes = new Set<string>();
    for (const r of d.routes) {
      if (r.transfers !== 0) continue;
      const [here, there] = direction === 'to' ? [r.arrival_airport_iata, r.departure_airport_iata] : [r.departure_airport_iata, r.arrival_airport_iata];
      if (cityOf(here) === homeCity) {
        const c = cityOf(there);
        if (c !== homeCity) codes.add(c);
      }
    }
    return [...codes].map((iata) => {
      const iso2 = d.cityCountry.get(iata) ?? '';
      return {
        iata,
        iso2,
        city: d.cityNames.get(iata) ?? { ru: iata, en: iata },
        country: d.countryNames.get(iso2) ?? { ru: iso2, en: iso2 },
      };
    });
  } catch {
    return null;
  }
}

/** Cities to check: all direct-route cities, plus our own destinations when connections are allowed. */
export async function citiesFor(homeCity: string, direction: FlightDirection, directOnly: boolean): Promise<DepartureCity[]> {
  const direct = await directCities(homeCity, direction);
  if (!direct?.length) return DEFAULT_DEPARTURES;
  return directOnly ? direct : [...direct, ...DEFAULT_DEPARTURES];
}

export async function airlineName(code?: string): Promise<string | undefined> {
  if (!code) return undefined;
  try {
    return (await directory()).airlines.get(code);
  } catch {
    return undefined;
  }
}
