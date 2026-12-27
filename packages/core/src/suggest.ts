import { DESTINATIONS, findOrigin } from './data';
import { distanceKm, estimateFlight, estimateProvider } from './providers/estimate';
import {
  VISA_RANK,
  type Destination,
  type ExcludeReason,
  type FlightProvider,
  type FlightQuote,
  type Passport,
  type SearchParams,
  type Suggestion,
  type SuggestResult,
  type VisaLevel,
} from './types';

export const CHILD_FARE = 0.8;
export const INFANT_FARE = 0.1;
export const CHILD_SPEND = 0.55;
export const INFANT_SPEND = 0.15;
/** connecting itinerary discount when the user accepts more stops than strictly needed */
export const CONNECTING_DISCOUNT = 0.88;
export const OVER_BUDGET_SLACK = 1.25;

export function bestPassport(dest: Destination, passports: Passport[]): { passport: Passport; visa: VisaLevel } {
  const list: Passport[] = passports.length ? passports : ['IL'];
  return list
    .map((p) => ({ passport: p, visa: dest.visa[p] }))
    .sort((a, b) => VISA_RANK[a.visa] - VISA_RANK[b.visa])[0];
}

export function interestScore(dest: Destination, p: SearchParams): number {
  if (!p.interests.length) return 0.5;
  return p.interests.reduce((s, k) => s + dest.interests[k], 0) / (3 * p.interests.length);
}

export function costs(dest: Destination, flight: FlightQuote, p: SearchParams) {
  const flightsUsd = flight.pricePerAdult * (p.adults + CHILD_FARE * p.children + INFANT_FARE * p.infants);
  const localUsd = p.mode === 'flights' ? 0 : p.days * dest.dailyUsd * (p.adults + CHILD_SPEND * p.children + INFANT_SPEND * p.infants);
  return { flightsUsd: Math.round(flightsUsd), localUsd: Math.round(localUsd), totalUsd: Math.round(flightsUsd + localUsd) };
}

export async function pool<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

export async function suggest(
  p: SearchParams,
  provider: FlightProvider = estimateProvider,
  destinations: Destination[] = DESTINATIONS,
): Promise<SuggestResult> {
  const origin = findOrigin(p.origin);
  if (!origin) throw new Error(`Unknown origin: ${p.origin}`);
  const excluded: Record<ExcludeReason, number> = { visited: 0, visa: 0, banned: 0, stops: 0, budget: 0 };
  const visited = new Set(p.visited.map((c) => c.toUpperCase()));

  // cheap filters first, so we don't spend API calls on destinations that can't be shown
  const candidates = destinations.filter((d) => {
    if (distanceKm(origin.lat, origin.lon, d.lat, d.lon) < 300) return false;
    const isVisited = visited.has(d.iso2);
    if (isVisited && p.onlyNew) return excluded.visited++, false;
    const { visa } = bestPassport(d, p.passports);
    if (visa === 'banned') return excluded.banned++, false;
    if (VISA_RANK[visa] > p.visaTolerance) return excluded.visa++, false;
    return true;
  });

  const sources = new Set<FlightQuote['source']>();
  const scored = await pool(candidates, 8, async (d): Promise<Suggestion | null> => {
    const est = estimateFlight(origin, d);
    let flight = (await provider.quote(origin, d, p, est)) ?? est;
    if (flight.source === 'estimate') {
      if (est.stops > p.maxStops) return (excluded.stops++, null);
      // the user accepts one more connection than needed: assume the cheaper connecting itinerary
      if (p.maxStops > est.stops) flight = { ...est, stops: est.stops + 1, pricePerAdult: Math.round(est.pricePerAdult * CONNECTING_DISCOUNT) };
    } else if (flight.stops > p.maxStops) {
      return (excluded.stops++, null);
    }
    sources.add(flight.source);
    const c = costs(d, flight, p);
    const { passport, visa } = bestPassport(d, p.passports);
    const isVisited = visited.has(d.iso2);
    const seasonScore = (d.season[p.month] ?? 1) / 2;
    const kids = p.children + p.infants > 0 ? d.kidFriendly / 3 : 1;
    // a whole trip should use the budget well; for flights only, cheaper is simply better
    const share = c.totalUsd / p.budgetUsd;
    const budgetFit = share > 1 ? 0.2 : p.mode === 'flights' ? 1 - 0.6 * share : 0.55 + 0.45 * share;
    const score = 0.45 * interestScore(d, p) + 0.15 * seasonScore + 0.1 * kids + 0.1 * (isVisited ? 0 : 1) + 0.2 * budgetFit;
    return {
      destination: d,
      flight,
      ...c,
      cheaperWithStops: flight.source === 'estimate' && p.maxStops > est.stops,
      passport,
      visa,
      seasonScore,
      matched: p.interests.filter((k) => d.interests[k] >= 2).sort((a, b) => d.interests[b] - d.interests[a]),
      visited: isVisited,
      score: Math.round(score * 1000) / 1000,
    };
  });

  const ok = scored.filter((s): s is Suggestion => !!s);
  const byScore = (a: Suggestion, b: Suggestion) => b.score - a.score;
  const fits = ok.filter((s) => s.totalUsd <= p.budgetUsd).sort(byScore);
  const overBudget = ok.filter((s) => s.totalUsd > p.budgetUsd && s.totalUsd <= p.budgetUsd * OVER_BUDGET_SLACK).sort(byScore);
  excluded.budget = ok.length - fits.length - overBudget.length;

  return {
    fits: fits.slice(0, 9),
    overBudget: overBudget.slice(0, 3),
    excluded,
    priceSource: sources.size > 1 ? 'mixed' : sources.has('travelpayouts') ? 'travelpayouts' : 'estimate',
  };
}
