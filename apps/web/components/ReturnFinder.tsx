'use client';

import { useEffect, useRef, useState } from 'react';
import { googleFlightsUrl, type Locale, type OneWayQuote, type ReturnResult } from '@tripbudget/core';
import { DICTS } from '@/lib/i18n';

type Direction = 'to' | 'from' | 'both';
type Form = { to: string; date: string; returnDate: string; directOnly: boolean; adults: number; children: number; infants: number };
const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plusDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return localDate(d);
};

/**
 * direction 'to' — one-way flights into the home city from everywhere ("flight back");
 * direction 'both' — for every city with non-stop flights both ways, the cheapest out and back.
 */
export default function ReturnFinder({
  locale,
  origins,
  direction = 'to',
  onDirection,
}: {
  locale: Locale;
  origins: { id: string; iata: string; name: string }[];
  direction?: Direction;
  onDirection?: (d: Direction) => void;
}) {
  const t = DICTS[locale];
  const both = direction === 'both';
  const out = direction !== 'to';
  const KEY = both ? 'tb-roundtrip-v1' : out ? 'tb-from-v1' : 'tb-return-v1';
  const tag = locale === 'ru' ? 'ru-RU' : 'en-GB';
  const usd = (n: number) => '$' + Math.round(n).toLocaleString(tag);
  const today = localDate(new Date());
  const [form, setForm] = useState<Form>(() => {
    const d = plusDays(localDate(new Date()), 14);
    return { to: 'tlv', date: d, returnDate: plusDays(d, 7), directOnly: true, adults: 2, children: 0, infants: 0 };
  });
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<(ReturnResult & { checked?: number }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const req = useRef(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (saved && typeof saved === 'object')
        setForm((f) => {
          const date = saved.date >= today ? saved.date : f.date;
          const returnDate = saved.returnDate >= date ? saved.returnDate : plusDays(date, 7);
          return { ...f, ...saved, date, returnDate };
        });
    } catch {}
    setReady(true);
  }, [today, KEY]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(form));
    } catch {}
    const id = ++req.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const body = { ...form, direction, returnDate: both ? form.returnDate : undefined };
        const res = await fetch('/api/return', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as ReturnResult & { checked?: number };
        if (id === req.current) {
          setResult(data);
          setError(false);
        }
      } catch {
        if (id === req.current) setError(true);
      } finally {
        if (id === req.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [form, ready, direction, both, KEY]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: 'adults' | 'children' | 'infants') => (e: React.ChangeEvent<HTMLInputElement>) => set(k, Math.max(0, Number(e.target.value) || 0));
  const setDate = (v: string) => setForm((f) => ({ ...f, date: v, returnDate: f.returnDate < v ? plusDays(v, 7) : f.returnDate }));
  const home = origins.find((o) => o.id === form.to);
  const homeName = home?.name ?? '';
  const homeIata = home?.iata ?? 'TLV';
  const longDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(tag, { day: 'numeric', month: 'long', weekday: 'short' });
  const shortDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(tag, { day: 'numeric', month: 'short' });
  const time = (iso?: string) => (iso && iso.length >= 16 ? iso.slice(11, 16) : '');
  const dur = (m?: number) => (m ? `${Math.floor(m / 60)}:${pad(m % 60)}` : '');
  const title = both
    ? t.rtTitle(homeName, shortDate(form.date), shortDate(form.returnDate))
    : out
      ? t.fromTitle(homeName, longDate(form.date))
      : t.retTitle(homeName, longDate(form.date));

  const legView = (q: OneWayQuote, label?: string) => (
    <div className="fm">
      <span>
        {label && <span className="hint">{label} </span>}
        {q.date && both ? shortDate(q.date) + ' ' : ''}
        {time(q.departAt)}
        {q.dateShift ? <em className="shift"> {both ? t.retShiftShort : t.retShift(shortDate(q.date!))}</em> : null}
      </span>
      {q.airline && (
        <span className="hint">
          {q.airline}
          {q.flightNumber ? `\u00a0${q.flightNumber}` : ''}
          {q.durationMin ? ` · ${dur(q.durationMin)}` : ''} · {usd(q.price)}
        </span>
      )}
    </div>
  );

  return (
    <main className="wrap grid">
      <form onSubmit={(e) => e.preventDefault()} noValidate>
        {onDirection && (
          <label className="f">
            {t.dirLabel}
            <select id="rdir" value={direction} onChange={(e) => onDirection(e.target.value as Direction)}>
              <option value="from">{t.dirFrom}</option>
              <option value="to">{t.dirTo}</option>
              <option value="both">{t.dirBoth}</option>
            </select>
          </label>
        )}
        <p className="hint">{both ? t.rtLead : out ? t.fromLead : t.retLead}</p>
        <label className="f">
          {out ? t.from : t.retTo}
          <select id="rto" value={form.to} onChange={(e) => set('to', e.target.value)}>
            {origins.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <div className="row2">
          <label className="f">
            {both ? t.rtOut : t.retDate}
            <input id="rdate" type="date" min={today} value={form.date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          {both && (
            <label className="f">
              {t.rtBack}
              <input id="rback" type="date" min={form.date} value={form.returnDate} onChange={(e) => e.target.value && set('returnDate', e.target.value)} />
            </label>
          )}
        </div>
        <fieldset>
          <legend>{t.retPassengers}</legend>
          <div className="row">
            <label className="f">
              {t.adults}
              <input id="rad" type="number" min={1} max={9} inputMode="numeric" value={form.adults} onChange={num('adults')} />
            </label>
            <label className="f">
              {t.children}
              <input id="rki" type="number" min={0} max={9} inputMode="numeric" value={form.children} onChange={num('children')} />
            </label>
            <label className="f">
              {t.infants}
              <input id="rinf" type="number" min={0} max={4} inputMode="numeric" value={form.infants} onChange={num('infants')} />
            </label>
          </div>
        </fieldset>
        <label className="tog">
          <input type="checkbox" id="rdirect" checked={form.directOnly} onChange={(e) => set('directOnly', e.target.checked)} /> {t.retDirect}
        </label>
      </form>

      <section className="out" aria-live="polite" aria-busy={loading}>
        <div className="top">
          <h2>{title}</h2>
          <span className="hint">{loading ? t.loading : ''}</span>
        </div>
        {error && <div className="empty">{t.error}</div>}
        {result?.priceSource === 'unavailable' && <div className="empty">{t.retUnavailable}</div>}
        {result?.priceSource === 'travelpayouts' && !result.options.length && <div className="empty">{t.retNone}</div>}
        {result && result.options.length > 0 && (
          <ol className={'flights' + (both ? ' rt' : '') + (loading ? ' dim' : '')}>
            {result.options.map((o, i) => {
              const first = o.quote;
              const back = o.back;
              const gf = googleFlightsUrl(
                {
                  from: out ? homeIata : o.city.iata,
                  to: out ? o.city.iata : homeIata,
                  date: first.date ?? form.date,
                  returnDate: both ? back?.date ?? form.returnDate : undefined,
                  adults: form.adults,
                  children: form.children,
                  infants: form.infants,
                  maxStops: form.directOnly ? 0 : undefined,
                },
                locale,
              );
              return (
                <li key={o.city.iata} className={i === 0 ? 'best' : ''}>
                  <div className="fr">
                    <b>{o.city.city[locale]}</b>
                    <span className="hint">
                      {o.city.country[locale]} · {o.city.iata}
                    </span>
                  </div>
                  {both ? (
                    <div className="legs">
                      {legView(first, t.rtThere)}
                      {back && legView(back, t.rtReturn)}
                    </div>
                  ) : (
                    <div className="fm">
                      <span>
                        {time(first.departAt)}
                        {first.dateShift ? <em className="shift"> {t.retShift(shortDate(first.date!))}</em> : null}
                      </span>
                      {first.airline && (
                        <span className="hint">
                          {o.airlineName ?? first.airline} {first.airline}
                          {first.flightNumber ? `\u00a0${first.flightNumber}` : ''}
                          {first.durationMin ? ` · ${dur(first.durationMin)}` : ''}
                        </span>
                      )}
                      <span className="hint">{first.stops ? t.stopsN(first.stops) : t.direct}</span>
                    </div>
                  )}
                  <div className="fp">
                    <b>{usd(o.totalUsd)}</b>
                    <span className="hint">
                      {both ? `${usd((first.price + (back?.price ?? 0)))} ${t.perAdult}` : `${usd(first.price)} ${t.perAdult}`}
                    </span>
                  </div>
                  <div className="links">
                    {first.bookingUrl && (
                      <a className="cta sm" href={first.bookingUrl} target="_blank" rel="noopener sponsored">
                        {both ? t.rtBookOut : t.book}
                      </a>
                    )}
                    {both && back?.bookingUrl && (
                      <a className="cta sm" href={back.bookingUrl} target="_blank" rel="noopener sponsored">
                        {t.rtBookBack}
                      </a>
                    )}
                    <a className="gf" target="_blank" rel="noopener" href={gf}>
                      Google Flights
                    </a>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {result?.priceSource === 'travelpayouts' && (
          <p className="note">
            {result.checked ? `${(both ? t.rtChecked : out ? t.fromChecked : t.retChecked)(result.checked)} ` : ''}
            {t.retLive}
            {both ? ` ${t.rtNote}` : ''}
          </p>
        )}
      </section>
    </main>
  );
}
