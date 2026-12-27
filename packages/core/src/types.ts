export type Locale = 'ru' | 'en';
export type Localized = Record<Locale, string>;

export const INTERESTS = ['architecture', 'nature', 'animals', 'exotic', 'beach', 'food'] as const;
export type Interest = (typeof INTERESTS)[number];

/** free — no visa; eta — online authorisation / e-visa / visa on arrival; visa — consulate visa; banned — entry not allowed */
export type VisaLevel = 'free' | 'eta' | 'visa' | 'banned';
export const VISA_RANK: Record<VisaLevel, number> = { free: 0, eta: 1, visa: 2, banned: 9 };

export const PASSPORTS = ['IL', 'RU'] as const;
export type Passport = (typeof PASSPORTS)[number];

export type Region = 'me' | 'eu' | 'asia' | 'af' | 'am' | 'oc';

export interface Destination {
  id: string;
  /** ISO 3166-1 alpha-2, used for the visited-countries list */
  iso2: string;
  country: Localized;
  place: Localized;
  /** main airport or city IATA code used for flight prices */
  iata: string;
  lat: number;
  lon: number;
  /** mid-range spend per adult per day in USD: lodging share, food, local transport, activities */
  dailyUsd: number;
  interests: Record<Interest, 0 | 1 | 2 | 3>;
  visa: Record<Passport, VisaLevel>;
  /** 12 values, Jan..Dec: 0 off-season, 1 ok, 2 best */
  season: number[];
  /** 0..3 */
  kidFriendly: number;
  region: Region;
  /** 0..2 extra connections typically needed (islands, remote parks) */
  remote: number;
}

export interface Origin {
  id: string;
  iata: string;
  name: Localized;
  lat: number;
  lon: number;
  /** origin whose carriers cannot fly direct to EU / Americas / Oceania */
  restricted?: boolean;
}

/** trip — flights plus spending on the ground; flights — round-trip airfare only */
export type PlanMode = 'trip' | 'flights';

export interface SearchParams {
  mode: PlanMode;
  budgetUsd: number;
  days: number;
  origin: string;
  /** 0..11 */
  month: number;
  year: number;
  adults: number;
  /** 2–11 years */
  children: number;
  /** under 2 years */
  infants: number;
  interests: Interest[];
  /** 0 direct only, 1 up to one connection, 2 any */
  maxStops: 0 | 1 | 2;
  passports: Passport[];
  /** 0 visa-free only, 1 + online authorisation, 2 + consulate visa */
  visaTolerance: 0 | 1 | 2;
  /** ISO2 codes */
  visited: string[];
  onlyNew: boolean;
}

export interface FlightQuote {
  /** round trip, one adult, USD */
  pricePerAdult: number;
  stops: number;
  source: 'estimate' | 'travelpayouts';
  bookingUrl?: string;
  departDate?: string;
  returnDate?: string;
}

export interface OneWayQuote {
  /** one adult, USD */
  price: number;
  stops: number;
  source: 'estimate' | 'travelpayouts';
  /** ISO date-time of departure, when known */
  departAt?: string;
  /** YYYY-MM-DD of departure */
  date?: string;
  /** days between the found flight and the requested date (0 = exact date) */
  dateShift?: number;
  airline?: string;
  flightNumber?: string;
  durationMin?: number;
  bookingUrl?: string;
}

export interface FlightProvider {
  name: string;
  quote(origin: Origin, dest: Destination, params: SearchParams, estimate: FlightQuote): Promise<FlightQuote | null>;
  /** cheapest one-way fare on a specific date (YYYY-MM-DD); null when the provider has nothing */
  oneWay?(fromIata: string, toIata: string, date: string, directOnly: boolean): Promise<OneWayQuote | null>;
}

/** 'to' — flights into the home city (the way back); 'from' — out of it; 'both' — out and back */
export type FlightDirection = 'to' | 'from' | 'both';

export interface ReturnParams {
  /** origin id from ORIGINS: the home city */
  to: string;
  direction: FlightDirection;
  /** YYYY-MM-DD; for 'both', the outbound date */
  date: string;
  /** YYYY-MM-DD; return date for 'both' */
  returnDate?: string;
  directOnly: boolean;
  adults: number;
  children: number;
  infants: number;
}

/** a city flights can leave from */
export interface DepartureCity {
  iata: string;
  city: Localized;
  country: Localized;
  iso2: string;
}

export interface ReturnOption {
  /** the other end of the flight: where it leaves from ('to') or where it goes ('from') */
  city: DepartureCity;
  /** airline name for quote.airline, when known */
  airlineName?: string;
  /** outbound flight (or the only flight for one-way searches) */
  quote: OneWayQuote;
  /** return flight, for 'both' */
  back?: OneWayQuote;
  /** whole party, USD, both legs for 'both' */
  totalUsd: number;
}

export interface ReturnResult {
  options: ReturnOption[];
  /** 'unavailable' — no live fare source configured, so nothing is listed */
  priceSource: 'travelpayouts' | 'unavailable';
}

export interface Suggestion {
  destination: Destination;
  flight: FlightQuote;
  flightsUsd: number;
  localUsd: number;
  totalUsd: number;
  /** a cheaper connecting itinerary was assumed because the user tolerates more stops */
  cheaperWithStops: boolean;
  passport: Passport;
  visa: VisaLevel;
  seasonScore: number;
  matched: Interest[];
  visited: boolean;
  /** 0..1 */
  score: number;
}

export type ExcludeReason = 'visited' | 'visa' | 'banned' | 'stops' | 'budget';

export interface SuggestResult {
  fits: Suggestion[];
  overBudget: Suggestion[];
  excluded: Record<ExcludeReason, number>;
  priceSource: 'estimate' | 'travelpayouts' | 'mixed';
}
