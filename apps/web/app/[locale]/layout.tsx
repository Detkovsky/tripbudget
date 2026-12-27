import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Tripbudget',
  description: 'Trip ideas that fit your budget, passports and family.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale}>
      <head>
        {/* Travelpayouts Drive: turns travel links into partner links */}
        <script
          data-cmp-ab="2"
          dangerouslySetInnerHTML={{
            __html: `(function(){var s=document.createElement("script");s.async=1;s.setAttribute("data-cmp-ab","2");s.src="https://tp-em.com/NjI2NDIw.js?t=626420";document.head.appendChild(s);})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
