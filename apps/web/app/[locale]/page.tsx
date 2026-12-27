import { notFound } from 'next/navigation';
import { DESTINATIONS, ORIGINS } from '@tripbudget/core';
import { DICTS, LOCALES, isLocale } from '@/lib/i18n';
import App from '@/components/App';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return isLocale(locale) ? { title: DICTS[locale].title } : {};
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = DICTS[locale];
  const countries = [...new Map(DESTINATIONS.map((d) => [d.iso2, d.country[locale]])).entries()]
    .map(([iso2, name]) => ({ iso2, name }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const origins = ORIGINS.map((o) => ({ id: o.id, iata: o.iata, name: o.name[locale] }));

  return (
    <>
        <header className="band hero">
          <svg viewBox="0 0 560 260" aria-hidden="true">
            <circle cx="440" cy="250" r="150" fill="#ff5a36" opacity=".9" />
            <path d="M0 235 Q140 200 280 228 T560 215 V260 H0Z" fill="#083f49" />
            <path d="M40 210 C140 40 360 20 520 120" fill="none" stroke="#f4fbf9" strokeWidth="2.5" strokeDasharray="2 10" strokeLinecap="round" />
            <circle cx="40" cy="210" r="7" fill="#f4fbf9" />
            <circle cx="520" cy="120" r="7" fill="#ffe1d6" />
          </svg>
          <div className="wrap">
            <nav className="lang">
              {LOCALES.map((l) => (
                <a key={l} href={`/${l}`} aria-current={l === locale ? 'page' : undefined}>
                  {l.toUpperCase()}
                </a>
              ))}
            </nav>
            <h1>{t.title}</h1>
            <p>{t.lead}</p>
          </div>
        </header>
        <App locale={locale} countries={countries} origins={origins} />
    </>
  );
}
