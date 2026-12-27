'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@tripbudget/core';
import { DICTS } from '@/lib/i18n';
import Planner from './Planner';
import ReturnFinder from './ReturnFinder';

type Tab = 'trip' | 'flights' | 'dated';
type Direction = 'from' | 'to' | 'both';
const DIR_HASH: Record<Direction, string> = { from: 'from', to: 'return', both: 'roundtrip' };
const DIR_KEY = 'tb-direction-v1';

function fromHash(h: string): { tab: Tab; dir?: Direction } {
  if (h === '#flights') return { tab: 'flights' };
  const dir = (Object.keys(DIR_HASH) as Direction[]).find((d) => `#${DIR_HASH[d]}` === h);
  return dir ? { tab: 'dated', dir } : { tab: 'trip' };
}

export default function App(props: { locale: Locale; countries: { iso2: string; name: string }[]; origins: { id: string; iata: string; name: string }[] }) {
  const t = DICTS[props.locale];
  const [tab, setTab] = useState<Tab>('trip');
  const [dir, setDir] = useState<Direction>('from');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DIR_KEY) as Direction | null;
      if (saved && saved in DIR_HASH) setDir(saved);
    } catch {}
    const sync = () => {
      const h = fromHash(location.hash);
      setTab(h.tab);
      if (h.dir) setDir(h.dir);
    };
    sync();
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);

  const setHash = (h: string) => history.replaceState(null, '', h ? `#${h}` : location.pathname);
  const go = (next: Tab) => {
    setTab(next);
    setHash(next === 'trip' ? '' : next === 'flights' ? 'flights' : DIR_HASH[dir]);
  };
  const changeDir = (d: Direction) => {
    setDir(d);
    setHash(DIR_HASH[d]);
    try {
      localStorage.setItem(DIR_KEY, d);
    } catch {}
  };

  return (
    <div className="band">
      <div className="wrap">
        <div className="tabs" role="tablist">
          {(['trip', 'flights', 'dated'] as Tab[]).map((k) => (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} onClick={() => go(k)}>
              {t.tabs[k]}
            </button>
          ))}
        </div>
      </div>
      {tab === 'dated' ? (
        <ReturnFinder key={dir} locale={props.locale} origins={props.origins} direction={dir} onDirection={changeDir} />
      ) : (
        <Planner {...props} mode={tab === 'flights' ? 'flights' : 'trip'} />
      )}
    </div>
  );
}
