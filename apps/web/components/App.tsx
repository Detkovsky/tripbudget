'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@tripbudget/core';
import { DICTS } from '@/lib/i18n';
import Planner from './Planner';
import ReturnFinder from './ReturnFinder';

type Tab = 'trip' | 'flights' | 'from' | 'rt' | 'ret';
const HASH: Record<Tab, string> = { trip: '', flights: 'flights', from: 'from', rt: 'roundtrip', ret: 'return' };
const fromHash = (h: string): Tab => (h === '#flights' ? 'flights' : h === '#return' ? 'ret' : h === '#roundtrip' ? 'rt' : h === '#from' ? 'from' : 'trip');

export default function App(props: { locale: Locale; countries: { iso2: string; name: string }[]; origins: { id: string; iata: string; name: string }[] }) {
  const t = DICTS[props.locale];
  const [tab, setTab] = useState<Tab>('trip');

  useEffect(() => {
    const sync = () => setTab(fromHash(location.hash));
    sync();
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);

  const go = (next: Tab) => {
    setTab(next);
    history.replaceState(null, '', HASH[next] ? `#${HASH[next]}` : location.pathname);
  };

  return (
    <div className="band">
      <div className="wrap">
        <div className="tabs" role="tablist">
          {(['trip', 'flights', 'from', 'rt', 'ret'] as Tab[]).map((k) => (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} onClick={() => go(k)}>
              {t.tabs[k]}
            </button>
          ))}
        </div>
      </div>
      {tab === 'ret' || tab === 'rt' || tab === 'from' ? (
        <ReturnFinder key={tab} locale={props.locale} origins={props.origins} direction={tab === 'rt' ? 'both' : tab === 'from' ? 'from' : 'to'} />
      ) : (
        <Planner {...props} mode={tab === 'flights' ? 'flights' : 'trip'} />
      )}
    </div>
  );
}
