"use client";

import Link from 'next/link';
import { useLanguage } from '../LanguageContext';

const translations = {
  sl: {
    nav: 'Navigacija',
    home: 'Domov',
    search: 'Iskalnik nepremičnin',
    legal: 'Pravno',
    tos: 'Pogoji uporabe',
    privacy: 'Politika zasebnosti',
    contact: 'Kontakt',
    support: 'info@vesta.si',
    copyright: (year: number) =>
      `© ${year} vesta.si Slovenija. Vse pravice pridržane. Podatki so informativne narave.`,
    tagline:
      'Zbira javno dostopne nepremičninske oglase iz agencijskih strani po Sloveniji in jih prikaže na enem mestu.',
  },
  en: {
    nav: 'Navigation',
    home: 'Home',
    search: 'Property Search',
    legal: 'Legal',
    tos: 'Terms of Service',
    privacy: 'Privacy Policy',
    contact: 'Contact',
    support: 'info@vesta.si',
    copyright: (year: number) =>
      `© ${year} vesta.si Slovenia. All rights reserved. Data is for informational purposes only.`,
    tagline:
      'Gathers publicly available property listings from agency sites across Slovenia and shows them in one place.',
  },
};

export default function Footer() {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-[1280px] px-6 py-14 lg:px-8">
        <div className="grid grid-cols-2 gap-10 pb-12 md:grid-cols-4">

          <div className="col-span-2 md:col-span-1">
            <div className="mb-3 flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-ink">
              <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center border border-accent-bright">
                <span className="h-1.5 w-1.5 bg-accent-bright" />
              </span>
              <span>vesta<span className="text-accent">.si</span></span>
            </div>
            <p className="max-w-xs text-[13px] leading-relaxed text-ink2">
              {t.tagline}
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-[13px] font-semibold text-ink">{t.nav}</h4>
            <div className="flex flex-col gap-2 text-[13px] text-ink2">
              <Link href="/" className="transition-colors hover:text-ink">{t.home}</Link>
              <Link href="/search" className="transition-colors hover:text-ink">{t.search}</Link>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-[13px] font-semibold text-ink">{t.legal}</h4>
            <div className="flex flex-col gap-2 text-[13px] text-ink2">
              <Link href="/tos" className="transition-colors hover:text-ink">{t.tos}</Link>
              <Link href="/privacy" className="transition-colors hover:text-ink">{t.privacy}</Link>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-[13px] font-semibold text-ink">{t.contact}</h4>
            <a href={`mailto:${t.support}`} className="text-[13px] text-ink2 transition-colors hover:text-ink">
              {t.support}
            </a>
          </div>

        </div>

        <div className="border-t border-line pt-6 text-[12px] text-ink3">
          {t.copyright(new Date().getFullYear())}
        </div>
      </div>
    </footer>
  );
}
