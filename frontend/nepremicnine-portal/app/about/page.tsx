"use client";

import Link from 'next/link';
import { useLanguage } from '../LanguageContext';

const translations = {
  sl: {
    back: '← Nazaj na začetno stran',
    title: 'O portalu vesta.si',
    intro: `Iskanje novega doma ali investicijske priložnosti je pogosto dolgotrajen postopek, razpršen med desetinami različnih spletnih oglasnikov in agencijskih strani. Portal vesta.si je nastal z enim preprostim ciljem: združiti celoten slovenski nepremičninski trg na enem mestu.`,
    whatIsTitle: 'Kaj je vesta.si?',
    whatIs: `vesta.si ni nepremičninska agencija, temveč informacijski iskalnik in agregator nepremičninskih oglasov. S pomočjo avtomatizirane tehnologije redno indeksiramo javno dostopne oglase z različnih virov po vsej Sloveniji. Uporabnikom omogočamo hitro filtriranje, primerjavo cen in pregled ponudbe brez dolgotrajnega brskanja po različnih portalih.`,
    speed: 'Hitrost in učinkovitost',
    speedDesc: 'Vsi aktualni oglasi na enem mestu, osveženi in pripravljeni na iskanje.',
    privacy: 'Brez registracije',
    privacyDesc: 'Iskalnik lahko uporabljate anonimno, brez vnosa osebnih podatkov.',
    visionTitle: 'Naša vizija',
    vision: 'Želimo prinesti večjo preglednost na področje nepremičnin v Sloveniji. Zavedamo se pomembnosti točnih podatkov, zato nenehno izboljšujemo algoritme za prepoznavanje lokacij, analizo cenovnih trendov in odstranjevanje podvojenih oglasov.',
    howTitle: 'Kako delujemo?',
    how: 'Ko na našem portalu kliknete na posamezen oglas, vas sistem preusmeri neposredno na izvorno spletno stran ponudnika (agencije ali zasebnega oglaševalca). Tako prinašamo ciljno usmerjen obisk izvornim oglaševalcem, kupcem pa najhitrejšo pot do kontakta s prodajalcem.',
    contactLabel: 'Imate vprašanje, predlog ali želite sodelovati?',
    contactSub: 'Pišite nam na naš uradni elektronski naslov:',
  },
  en: {
    back: '← Back to home',
    title: 'About vesta.si',
    intro: `Finding a new home or investment opportunity is often a lengthy process scattered across dozens of listing sites and agency pages. The vesta.si portal was created with one simple goal: to bring the entire Slovenian real-estate market together in one place.`,
    whatIsTitle: 'What is vesta.si?',
    whatIs: `vesta.si is not a real-estate agency but an information search engine and listing aggregator. Using automated technology, we regularly index publicly available listings from various sources across Slovenia. We let users quickly filter, compare prices and browse the offer without scrolling through different portals.`,
    speed: 'Speed and efficiency',
    speedDesc: 'All current listings in one place, refreshed and ready for search.',
    privacy: 'No registration',
    privacyDesc: 'You can use the search engine anonymously, without entering personal data.',
    visionTitle: 'Our vision',
    vision: 'We want to bring more clarity to the real-estate market in Slovenia. We know accurate data matters, so we keep improving our algorithms for location recognition, price-trend analysis and duplicate removal.',
    howTitle: 'How we work',
    how: 'When you click a listing on our portal, the system redirects you directly to the original website of the provider (agency or private advertiser). This brings targeted traffic to the original advertisers and gives buyers the fastest path to the seller.',
    contactLabel: 'Have a question, suggestion or want to collaborate?',
    contactSub: 'Write to us at our official email address:',
  },
};

export default function AboutUs() {
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <div className="bg-paper px-6 py-12 lg:px-8">
      <div className="mx-auto max-w-[760px] rounded-[16px] border border-line bg-surface p-6 sm:p-10 text-ink">

        <Link href="/" className="text-[13px] font-medium text-accent hover:underline">
          {t.back}
        </Link>

        <h1 className="mb-5 mt-4 text-[28px] font-semibold tracking-[-0.015em] text-ink">
          {t.title}
        </h1>

        <div className="space-y-5 text-[15px] leading-[1.7] text-ink2">
          <p>{t.intro}</p>

          <h2 className="mb-1 mt-8 text-[17px] font-semibold text-ink">{t.whatIsTitle}</h2>
          <p>{t.whatIs}</p>

          <div className="my-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[10px] border border-line bg-paper p-4">
              <h3 className="mb-1 font-semibold text-ink">{t.speed}</h3>
              <p className="text-[13px] leading-relaxed text-ink2">{t.speedDesc}</p>
            </div>
            <div className="rounded-[10px] border border-line bg-paper p-4">
              <h3 className="mb-1 font-semibold text-ink">{t.privacy}</h3>
              <p className="text-[13px] leading-relaxed text-ink2">{t.privacyDesc}</p>
            </div>
          </div>

          <h2 className="mb-1 mt-8 text-[17px] font-semibold text-ink">{t.visionTitle}</h2>
          <p>{t.vision}</p>

          <h2 className="mb-1 mt-8 text-[17px] font-semibold text-ink">{t.howTitle}</h2>
          <p>{t.how}</p>

          <hr className="my-8 border-line" />

          <div className="rounded-[10px] border border-line bg-paper p-5 text-center">
            <p className="mb-1 font-medium text-ink">{t.contactLabel}</p>
            <p className="text-[13px] text-ink2">{t.contactSub}</p>
            <a href="mailto:info@vesta.si" className="mt-1 block font-medium text-accent hover:underline">info@vesta.si</a>
          </div>
        </div>

      </div>
    </div>
  );
}
