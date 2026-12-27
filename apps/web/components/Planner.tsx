'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { INTERESTS, googleFlightsUrl, type ExcludeReason, type Interest, type Locale, type Passport, type PlanMode, type SuggestResult, type Suggestion } from '@tripbudget/core';
import { DICTS } from '@/lib/i18n';

type Form = {
  budgetUsd: number;
  days: number;
  origin: string;
  month: number;
  adults: number;
  children: number;
  infants: number;
  interests: Interest[];
  maxStops: 0 | 1 | 2;
  passports: Passport[];
  visaTolerance: 0 | 1 | 2;
  onlyNew: boolean;
};

const FORM_KEY = 'tb-form-v1';
const VISITED_KEY = 'tb-visited-v1';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function loadList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

export default function Planner({
  locale,
  countries,
  origins,
  mode,
}: {
  mode: PlanMode;
  locale: Locale;
  countries: { iso2: string; name: string }[];
  origins: { id: string; iata: string; name: string }[];
}) {
  const t = DICTS[locale];
  const flightsOnly = mode === 'flights';
  const usd = (n: number) => '$' + Math.round(n).toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US');

  const [form, setForm] = useState<Form>(() => ({
    budgetUsd: 5000,
    days: 8,
    origin: 'tlv',
    month: (new Date().getMonth() + 2) % 12,
    adults: 2,
    children: 2,
    infants: 0,
    interests: ['architecture', 'nature', 'animals'],
    maxStops: 1,
    passports: ['IL'],
    visaTolerance: 1,
    onlyNew: true,
  }));
  const originIata = origins.find((o) => o.id === form.origin)?.iata ?? 'TLV';
  const [visited, setVisited] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<SuggestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const req = useRef(0);

  useEffect(() => {
    setForm((f) => load(FORM_KEY, f));
    setVisited(loadList(VISITED_KEY));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    save(FORM_KEY, form);
    save(VISITED_KEY, visited);
    const id = ++req.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/suggest', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...form, visited, mode }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as SuggestResult;
        if (id === req.current) {
          setResult(data);
          setError(false);
        }
      } catch {
        if (id === req.current) setError(true);
      } finally {
        if (id === req.current) setLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [form, visited, ready, mode]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: 'budgetUsd' | 'days' | 'adults' | 'children' | 'infants') => (e: React.ChangeEvent<HTMLInputElement>) =>
    set(k, Math.max(0, Number(e.target.value) || 0));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const excludedText = useMemo(() => {
    if (!result) return '';
    const parts = (Object.entries(result.excluded) as [ExcludeReason, number][])
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${n} ${t.excluded[k]}`);
    return parts.length ? `${t.excludedPrefix}: ${parts.join(', ')}. ` : '';
  }, [result, t]);

  function card(s: Suggestion, best = false) {
    const d = s.destination;
    const w = Math.round((s.flightsUsd / s.totalUsd) * 100);
    return (
      <article key={s.destination.id} className={'c' + (best ? ' best' : '')}>
        <div>
          <h3>{d.country[locale]}</h3>
          <div className="cty">{d.place[locale]}</div>
        </div>
        <div className="price">
          <b>{usd(s.totalUsd)}</b>
          <small>
            {flightsOnly && `${usd(s.flight.pricePerAdult)} ${t.perAdult} · `}
            {t.total}
            {s.cheaperWithStops ? `, ${t.cheaper}` : ''}
          </small>
        </div>
        {!flightsOnly && <div>
          <div className="bar">
            <i className="fl" style={{ width: `${w}%` }} />
            <i className="lo" style={{ width: `${100 - w}%` }} />
          </div>
          <div className="leg">
            <span>
              {t.flights} <em>{usd(s.flightsUsd)}</em>
            </span>
            <span>
              {t.onSite} <em>{usd(s.localUsd)}</em>
            </span>
          </div>
        </div>}
        <div className="tags">
          {s.matched.map((k) => (
            <span key={k}>{t.interests[k].split(' ')[0]}</span>
          ))}
          {s.seasonScore === 1 && <span>{t.bestSeason}</span>}
          {s.seasonScore === 0 && <span className="g">{t.offSeason}</span>}
          <span className="g">{s.flight.source === 'estimate' ? t.stopsUnknown : s.flight.stops ? t.stopsN(s.flight.stops) : t.direct}</span>
          <span className="g">
            {t.visa[s.visa]} · {t.passportShort[s.passport]}
          </span>
          {s.visited ? <span className="g">{t.beenThere}</span> : <span>{t.newCountry}</span>}
        </div>
        {s.flight.departDate && (
          <div className="hint">
            {t.dates}: {s.flight.departDate} → {s.flight.returnDate}
          </div>
        )}
        <div className="score">
          {t.match}
          <i style={{ ['--w' as string]: `${Math.round(s.score * 100)}%` }} />
          {Math.round(s.score * 100)}%
        </div>
        {(s.flight.bookingUrl || s.flight.departDate) && (
          <div className="links">
            {s.flight.bookingUrl && (
              <a className="cta" href={s.flight.bookingUrl} target="_blank" rel="noopener sponsored">
                {t.book}
              </a>
            )}
            {s.flight.departDate && (
              <a
                className="gf"
                target="_blank"
                rel="noopener"
                href={googleFlightsUrl(
                  { from: originIata, to: d.iata, date: s.flight.departDate, returnDate: s.flight.returnDate, adults: form.adults, children: form.children, infants: form.infants, maxStops: form.maxStops === 0 ? 0 : undefined },
                  locale,
                )}
              >
                Google Flights
              </a>
            )}
          </div>
        )}
      </article>
    );
  }

  return (
      <main className="wrap grid">
        <form onSubmit={(e) => e.preventDefault()} noValidate>
          <div className="row2">
            <label className="f">
              {flightsOnly ? t.budgetFlights : t.budget}
              <input id="budget" type="number" min={300} step={100} inputMode="numeric" value={form.budgetUsd} onChange={num('budgetUsd')} />
            </label>
            <label className="f">
              {flightsOnly ? t.daysFlights : t.days}
              <input id="days" type="number" min={2} max={30} inputMode="numeric" value={form.days} onChange={num('days')} />
            </label>
          </div>
          <div className="row2">
            <label className="f">
              {t.from}
              <select id="from" value={form.origin} onChange={(e) => set('origin', e.target.value)}>
                {origins.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="f">
              {t.month}
              <select id="month" value={form.month} onChange={(e) => set('month', Number(e.target.value))}>
                {t.months.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="row">
            <label className="f">
              {t.adults}
              <input id="ad" type="number" min={1} max={9} inputMode="numeric" value={form.adults} onChange={num('adults')} />
            </label>
            <label className="f">
              {t.children}
              <input id="ki" type="number" min={0} max={9} inputMode="numeric" value={form.children} onChange={num('children')} />
            </label>
            <label className="f">
              {t.infants}
              <input id="inf" type="number" min={0} max={4} inputMode="numeric" value={form.infants} onChange={num('infants')} />
            </label>
          </div>

          <fieldset>
            <legend>{t.interestsLabel}</legend>
            <div className="chips">
              {INTERESTS.map((k) => (
                <label key={k}>
                  <input type="checkbox" id={`i_${k}`} checked={form.interests.includes(k)} onChange={() => set('interests', toggle(form.interests, k))} />
                  <span>{t.interests[k]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>{t.stopsLabel}</legend>
            <div className="chips seg">
              {t.stops.map((label, i) => (
                <label key={i}>
                  <input type="radio" name="tol" id={`tol${i}`} checked={form.maxStops === i} onChange={() => set('maxStops', i as 0 | 1 | 2)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>{t.passportsLabel}</legend>
            <div className="chips">
              {(['IL', 'RU'] as Passport[]).map((p) => (
                <label key={p}>
                  <input type="checkbox" id={`p${p}`} checked={form.passports.includes(p)} onChange={() => set('passports', toggle(form.passports, p))} />
                  <span>{t.passports[p]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>{t.visaLabel}</legend>
            <div className="chips seg">
              {t.visaTol.map((label, i) => (
                <label key={i}>
                  <input type="radio" name="vw" id={`vw${i}`} checked={form.visaTolerance === i} onChange={() => set('visaTolerance', i as 0 | 1 | 2)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>{t.visitedLabel}</legend>
            <label className="tog">
              <input type="checkbox" id="onlyNew" checked={form.onlyNew} onChange={(e) => set('onlyNew', e.target.checked)} /> {t.onlyNew}
            </label>
            <details>
              <summary>{t.visitedSummary(visited.length)}</summary>
              <div className="vlist">
                {countries.map((c) => (
                  <button key={c.iso2} type="button" className="vb" aria-pressed={visited.includes(c.iso2)} onClick={() => setVisited((v) => toggle(v, c.iso2))}>
                    {c.name}
                  </button>
                ))}
              </div>
            </details>
          </fieldset>
        </form>

        <section className="out" aria-live="polite" aria-busy={loading}>
          <div className="top">
            <h2>{result ? (result.fits.length ? t.found(result.fits.length, usd(form.budgetUsd)) : t.nothing) : t.loading}</h2>
            <span className="hint">
              {loading ? t.loading : t.party(form.adults, form.children, form.infants, form.days, t.months[form.month])}
            </span>
          </div>
          {error && <div className="empty">{t.error}</div>}
          {result && !result.fits.length && <div className="empty">{t.nothingHint}</div>}
          {result && (
            <div className={'cards' + (loading ? ' dim' : '')}>
              {result.fits.map((s, i) => (
                card(s, i === 0)
              ))}
            </div>
          )}
          {result && result.overBudget.length > 0 && (
            <>
              <h2 className="over">{t.over}</h2>
              <div className="cards">
                {result.overBudget.map((s) => card(s))}
              </div>
            </>
          )}
          {result && (
            <p className="note">
              {flightsOnly && `${t.flightsLead} `}
              {excludedText}
              {result.priceSource === 'estimate' ? t.noteEstimate : t.noteLive}
            </p>
          )}
        </section>
      </main>
  );
}
