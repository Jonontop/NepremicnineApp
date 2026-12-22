"use client";

import Link from 'next/link';
import { useLanguage } from './LanguageContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faExclamationTriangle, faArrowLeft } from '@fortawesome/free-solid-svg-icons';

const translations = {
  sl: {
    title: 'Stran ne obstaja',
    desc: 'Iskana nepremičninska podstran je verjetno potekla, bila umaknjena ali pa je vnesen napačen naslov.',
    back: 'Nazaj na prvo stran',
  },
  en: {
    title: 'Page not found',
    desc: 'The property page you are looking for has likely expired, been removed, or the address is incorrect.',
    back: 'Back to home',
  },
};

export default function NotFound() {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-paper px-6 py-16 text-ink">
      <div className="w-full max-w-md rounded-[16px] border border-line bg-surface p-8 text-center">

        <FontAwesomeIcon icon={faExclamationTriangle} className="mx-auto mb-5 h-5 w-5 text-ink3" />

        <div className="mb-2 font-mono text-[13px] tabular-nums text-ink3">404</div>
        <h1 className="mb-2 text-[24px] font-semibold tracking-[-0.015em] text-ink">{t.title}</h1>

        <p className="mb-7 text-[14px] leading-relaxed text-ink2">
          {t.desc}
        </p>

        <Link
          href="/"
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent-solid px-5 text-[13px] font-medium text-accent-ink transition-opacity hover:opacity-90"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
          {t.back}
        </Link>
      </div>
    </div>
  );
}
