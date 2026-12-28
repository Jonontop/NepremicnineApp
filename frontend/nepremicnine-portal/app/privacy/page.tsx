'use client';

import Link from 'next/link';
import { useLanguage } from '../LanguageContext';

const LAST_UPDATED = '27. 12. 2026';

const content = {
  sl: {
    back: '← Nazaj na začetno stran',
    title: 'Pravilnik o zasebnosti (Privacy Policy)',
    updated: `Zadnja posodobitev: ${LAST_UPDATED}`,
    s1h: '1. Splošne informacije',
    s1p: (
      <>
        Upravljavec spletnega mesta <strong>vesta.si</strong> (v nadaljevanju: &quot;Portal&quot;) spoštuje vašo zasebnost in se zavezuje k varovanju osebnih podatkov v skladu s slovensko zakonodajo (ZVOP-2) in Splošno uredbo EU o varstvu podatkov (GDPR). Ta pravilnik pojasnjuje, kako Portal ravna s podatki med vašim obiskom.
      </>
    ),
    s2h: '2. Katere podatke zbiramo in zakaj?',
    s2p: (
      <>
        vesta.si deluje kot informacijski iskalnik in <strong>ne zahteva registracije uporabnikov</strong>. To pomeni, da med obiskom ne zbiramo vašega imena, priimka, telefonske številke, domačega naslova ali elektronske pošte.
      </>
    ),
    s2b: 'Zbiramo le naslednje tehnične podatke:',
    s2li1: (
      <>
        <strong>Log datoteke strežnika:</strong> IP naslov (anonimiziran), vrsta brskalnika, operacijski sistem, čas dostopa in podstrani, ki jih obiščete. Ti podatki se zbirajo avtomatsko za zagotavljanje varnosti strežnika in preprečevanje zlorab (npr. DDoS napadov).
      </>
    ),
    s2li2: (
      <>
        <strong>Anonimna analitika:</strong> Spremljamo splošno obiskanost spletne strani (npr. koliko ljudi si ogleda določeno regijo), pri čemer so vsi podatki popolnoma združeni (agregirani) in vas ni mogoče osebno identificirati.
      </>
    ),
    s3h: '3. Osebni podatki znotraj nepremičninskih oglasov',
    s3p1: (
      <>
        Ker Portal avtomatizirano indeksira javno dostopne nepremičninske oglase, se lahko v opisih oglasov ali kontaktnih podatkih pojavijo imena, telefonske številke ali elektronski naslovi kontaktnih oseb oziroma agentov, ki so jih <strong>oglaševalci sami javno objavili</strong> na izvornih straneh.
      </>
    ),
    s3p2: (
      <>
        <strong>Pomembno:</strong> Portal teh podatkov ne uporablja za lastne namene, jih ne obdeluje, ne shranjuje v samostojne zbirke osebnih podatkov in jih ne posreduje tretjim osebam. Prikazani so izključno z namenom pravilne preusmeritve kupca k izvornemu ponudniku oglasov.
      </>
    ),
    s4h: '4. Piškotki (Cookies)',
    s4p: 'Portal uporablja le nujno potrebne sistemske piškotke, ki so potrebni za nemoteno tehnično delovanje spletnega mesta (npr. shranjevanje vaše izbire med temnim in svetlim načinom ali filtrirnih nastavitev za čas trajanja seje). Ne uporabljamo invazivnih piškotkov za sledenje vašim navadam na drugih spletnih straneh ali za ciljano oglaševanje tretjih oseb.',
    s5h: '5. Vaše pravice (GDPR)',
    s5p1: 'Skladno z GDPR imate pravico do dostopa, popravka, izbrisa ali omejitve obdelave podatkov.',
    s5p2: (
      <>
        Če ste nepremičninski agent ali zasebni oglaševalec in opazite, da so vaši kontaktni podatki (ki so bili prepisani iz javnega oglasa) prikazani na našem Portalu, vi pa tega ne želite, nam pišite na: <span className="text-accent underline font-semibold">info@vesta.si</span>. Vaše kontaktne podatke ali oglas bomo nemudoma in trajno izbrisali iz našega sistema.
      </>
    ),
    s6h: '6. Spremembe pravilnika o zasebnosti',
    s6p: 'Upravljavec si pridržuje pravico do posodobitve tega Pravilnika o zasebnosti. Vsaka sprememba bo objavljena na tej podstrani z navedbo datuma zadnje posodobitve.',
  },
  en: {
    back: '← Back to home',
    title: 'Privacy Policy',
    updated: `Last updated: ${LAST_UPDATED}`,
    s1h: '1. General information',
    s1p: (
      <>
        The operator of the website <strong>vesta.si</strong> (the &quot;Portal&quot;) respects your privacy and commits to protecting personal data under Slovenian law (ZVOP-2) and the EU General Data Protection Regulation (GDPR). This policy explains how the Portal handles data during your visit.
      </>
    ),
    s2h: '2. What data do we collect and why?',
    s2p: (
      <>
        vesta.si works as an information search engine and <strong>does not require user registration</strong>. This means we do not collect your name, surname, phone number, home address or email during your visit.
      </>
    ),
    s2b: 'We collect only the following technical data:',
    s2li1: (
      <>
        <strong>Server log files:</strong> IP address (anonymised), browser type, operating system, access time and the subpages you visit. This data is collected automatically to keep the server safe and prevent abuse (for example DDoS attacks).
      </>
    ),
    s2li2: (
      <>
        <strong>Anonymous analytics:</strong> We track overall website traffic (for example how many people view a region). All data is fully aggregated and cannot identify you personally.
      </>
    ),
    s3h: '3. Personal data inside real estate listings',
    s3p1: (
      <>
        Because the Portal automatically indexes publicly available real estate listings, listing descriptions or contact details may contain names, phone numbers or email addresses of contact persons or agents that the <strong>advertisers published publicly themselves</strong> on the source websites.
      </>
    ),
    s3p2: (
      <>
        <strong>Important:</strong> The Portal does not use this data for its own purposes, does not process it, does not store it in separate personal data collections and does not pass it to third parties. It is shown only to redirect the buyer correctly to the original listing provider.
      </>
    ),
    s4h: '4. Cookies',
    s4p: 'The Portal uses only strictly necessary system cookies needed for the website to work (for example saving your dark/light theme choice or filter settings for the session). We do not use invasive cookies to track your behaviour on other websites or for third-party targeted advertising.',
    s5h: '5. Your rights (GDPR)',
    s5p1: 'Under the GDPR you have the right to access, correct, erase or restrict the processing of data.',
    s5p2: (
      <>
        If you are a real estate agent or a private advertiser and see your contact details (copied from a public listing) on our Portal and do not want that, write to: <span className="text-accent underline font-semibold">info@vesta.si</span>. We will delete your contact details or listing from our system immediately and permanently.
      </>
    ),
    s6h: '6. Changes to this privacy policy',
    s6p: 'The operator reserves the right to update this Privacy Policy. Every change will be published on this page with the date of the last update.',
  },
};

export default function PrivacyPolicy() {
  const { language } = useLanguage();
  const t = content[language];

  return (
    <div className="bg-paper px-6 py-12 lg:px-8">
      <div className="max-w-[760px] mx-auto bg-surface p-6 sm:p-10 rounded-[16px] border border-line text-ink2">
        <Link href="/" className="text-[13px] text-accent hover:underline font-medium">
          {t.back}
        </Link>

        <h1 className="text-[28px] font-semibold tracking-[-0.015em] text-ink mt-4 mb-2">
          {t.title}
        </h1>
        <p className="text-[13px] text-ink3 mb-8">{t.updated}</p>

        <section className="space-y-4">
          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s1h}</h2>
            <p className="text-[15px] leading-[1.7]">{t.s1p}</p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s2h}</h2>
            <p className="text-[15px] leading-[1.7] mb-3">{t.s2p}</p>
            <div className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line space-y-2 text-ink2">
              <p className="font-semibold text-ink">{t.s2b}</p>
              <ul className="list-disc list-inside space-y-1 text-[14px] text-ink2">
                <li>{t.s2li1}</li>
                <li>{t.s2li2}</li>
              </ul>
            </div>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s3h}</h2>
            <p className="text-[15px] leading-[1.7] mb-2">{t.s3p1}</p>
            <p className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line text-ink2">
              {t.s3p2}
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s4h}</h2>
            <p className="text-[15px] leading-[1.7]">{t.s4p}</p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s5h}</h2>
            <p className="text-[15px] leading-[1.7] mb-2">{t.s5p1}</p>
            <p className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line text-ink2">
              {t.s5p2}
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s6h}</h2>
            <p className="text-[15px] leading-[1.7]">{t.s6p}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
