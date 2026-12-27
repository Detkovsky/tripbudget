'use client';

import { useEffect, useRef, useState } from 'react';
import { googleFlightsUrl, type Locale, type ReturnResult } from '@tripbudget/core';
import { DICTS } from '@/lib/i18n';

type Form = { to: string; date: string; directOnly: boolean; adults: number; children: number; infants: number };
const KEY = 'tb-return-v1';
const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function ReturnFinder({ locale, origins }: { locale: Locale; origins: { id: string; iata: string; name: string }[] }) {
  const t = DICTS[locale];
  const tag = locale === 'ru' ? 'ru-RU' : 'en-GB';
  const usd = (n: number) => '$' + Math.round(n).toLocaleString(tag);
  const today = localDate(new Date());
  const [form, setForm] = useState<Form>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return { to: 'tlv', date: localDate(d), directOnly: true, adults: 2, children: 0, infants: 0 };
  });
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<(ReturnResult & { checked?: number }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const req = useRef(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (saved && typeof saved === 'object') setForm((f) => ({ ...f, ...saved, date: saved.date >= today ? saved.date : f.date }));
    } catch {}
    setReady(true);
  }, [today]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(form));
    } catch {}
    const id = ++req.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/return', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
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
  }, [form, ready]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: 'adults' | 'children' | 'infants') => (e: React.ChangeEvent<HTMLInputElement>) => set(k, Math.max(0, Number(e.target.value) || 0));
  const home = origins.find((o) => o.id === form.to);
  const homeName = home?.name ?? '';
  const homeIata = home?.iata ?? 'TLV';
  const dateLabel = new Date(form.date + 'T12:00:00').toLocaleDateString(tag, { day: 'numeric', month: 'long', weekday: 'short' });
  const time = (iso?: string) => (iso && iso.length >= 16 ? iso.slice(11, 16) : '');
  const shortDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(tag, { day: 'numeric', month: 'short' });
  const dur = (m?: number) => (m ? `${Math.floor(m / 60)}:${pad(m % 60)}` : '');

  return (
    <main className="wrap grid">
      <form onSubmit={(e) => e.preventDefault()} noValidate>
        <p className="hint">{t.retLead}</p>
        <div className="row2">
          <label className="f">
            {t.retTo}
            <select id="rto" value={form.to} onChange={(e) => set('to', e.target.value)}>
              {origins.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            {t.retDate}
            <input id="rdate" type="date" min={today} value={form.date} onChange={(e) => e.target.value && set('date', e.target.value)} />
          </label>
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
          <h2>{t.retTitle(homeName, dateLabel)}</h2>
          <span className="hint">{loading ? t.loading : ''}</span>
        </div>
        {error && <div className="empty">{t.error}</div>}
        {result?.priceSource === 'unavailable' && <div className="empty">{t.retUnavailable}</div>}
        {result?.priceSource === 'travelpayouts' && !result.options.length && <div className="empty">{t.retNone}</div>}
        {result && result.options.length > 0 && (
          <ol className={'flights' + (loading ? ' dim' : '')}>
            {result.options.map((o, i) => (
              <li key={o.from.iata} className={i === 0 ? 'best' : ''}>
                <div className="fr">
                  <b>{o.from.city[locale]}</b>
                  <span className="hint">
                    {o.from.country[locale]} · {o.from.iata}
                  </span>
                </div>
                <div className="fm">
                  {o.quote.departAt && (
                    <span>
                      {time(o.quote.departAt)}
                      {o.quote.dateShift ? <em className="shift"> {t.retShift(shortDate(o.quote.date!))}</em> : null}
                    </span>
                  )}
                  {o.quote.airline && (
                    <span className="hint">
                      {o.airlineName ?? o.quote.airline} {o.quote.airline}
                      {o.quote.flightNumber ? `\u00a0${o.quote.flightNumber}` : ''}
                      {o.quote.durationMin ? ` · ${dur(o.quote.durationMin)}` : ''}
                    </span>
                  )}
                  <span className="hint">{o.quote.stops ? t.stopsN(o.quote.stops) : t.direct}</span>
                </div>
                <div className="fp">
                  <b>{usd(o.totalUsd)}</b>
                  <span className="hint">
                    {usd(o.quote.price)} {t.perAdult}
                  </span>
                </div>
                <div className="links">
                  {o.quote.bookingUrl && (
                    <a className="cta sm" href={o.quote.bookingUrl} target="_blank" rel="noopener sponsored">
                      {t.book}
                    </a>
                  )}
                  <a
                    className="gf"
                    target="_blank"
                    rel="noopener"
                    href={googleFlightsUrl(
                      { from: o.from.iata, to: homeIata, date: o.quote.date ?? form.date, adults: form.adults, children: form.children, infants: form.infants, maxStops: form.directOnly ? 0 : undefined },
                      locale,
                    )}
                  >
                    Google Flights
                  </a>
                </div>
              </li>
            ))}
          </ol>
        )}
        {result?.priceSource === 'travelpayouts' && (
          <p className="note">
            {result.checked ? `${t.retChecked(result.checked)} ` : ''}
            {t.retLive}
          </p>
        )}
      </section>
    </main>
  );
}
