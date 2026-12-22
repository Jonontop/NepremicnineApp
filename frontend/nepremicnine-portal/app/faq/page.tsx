"use client";

import Link from 'next/link';
import { useLanguage } from '../LanguageContext';

const faqData = {
  sl: [
    {
      q: "Kaj je vesta.si in kako deluje?",
      a: "vesta.si je nepremičninski iskalnik in agregator oglasov. Naš sistem samodejno pregleduje javno dostopne nepremičninske oglase v Sloveniji in jih združuje v enoten, pregleden iskalnik. Ko najdete nepremičnino, ki vas zanima, vas s klikom preusmerimo na izvorno stran, kjer stopite v stik s prodajalcem ali agencijo."
    },
    {
      q: "Ali je uporaba portala plačljiva ali zahteva registracijo?",
      a: "Ne. Uporaba portala vesta.si je za iskalce nepremičnin brezplačna in ne zahteva registracije ali vnosa osebnih podatkov."
    },
    {
      q: "Ali vesta.si posreduje pri prodaji ali oddaji nepremičnin?",
      a: "Ne, vesta.si ni nepremičninska agencija in ne opravlja storitev posredovanja. Smo izključno tehnološka platforma (iskalnik). Za vsa vprašanja glede ogledov, cen in nakupa se morate obrniti neposredno na izvornega ponudnika oglasa preko povezave na naši strani."
    },
    {
      q: "Podatki v oglasu (cena, kvadratura) niso točni. Zakaj?",
      a: "Ker se vsi podatki osvežujejo avtomatsko iz zunanjih javnih virov, lahko pride do zamika pri posodobitvi ali napake na izvorni strani. vesta.si ne jamči za stoodstotno točnost teh podatkov. Svetujemo vam, da točne informacije vedno preverite neposredno na spletni strani izvornega oglaševalca."
    },
    {
      q: "Sem lastnik nepremičnine ali agent in želim odstraniti svoj oglas z vesta.si. Kako?",
      a: "Spoštujemo vašo željo. Če ne želite, da se vaši oglasi prikazujejo v našem iskalniku, nam pišite na info@vesta.si s povezavo do oglasa ali virom. Vaše oglase bomo odstranili v roku 48 ur."
    },
    {
      q: "Kako pogosto osvežujete podatke o oglasih?",
      a: "Naši algoritmi pregledujejo in osvežujejo oglasne vire večkrat dnevno, s čimer zagotavljamo, da so novi oglasi hitro vidni, potekli ali umaknjeni oglasi pa čim prej odstranjeni iz naših rezultatov iskanja."
    }
  ],
  en: [
    {
      q: "What is vesta.si and how does it work?",
      a: "vesta.si is a real-estate search engine and listing aggregator. Our system automatically scans publicly available property listings in Slovenia and combines them into a single, clear search engine. Once you find a property you're interested in, a click redirects you to the original page where you can contact the seller or agency."
    },
    {
      q: "Is the portal free or does it require registration?",
      a: "No. Using vesta.si is free for property seekers and requires no registration or personal data."
    },
    {
      q: "Does vesta.si act as an intermediary in property sales or rentals?",
      a: "No, vesta.si is not a real-estate agency and does not provide brokerage services. We are only a technology platform (search engine). For all questions regarding viewings, prices and purchases you must contact the original listing provider through the link on our site."
    },
    {
      q: "The listing data (price, floor area) is not accurate. Why?",
      a: "All data is refreshed automatically from external public sources, so there can be a delay in updates or an error on the source page. vesta.si does not guarantee that this data is completely accurate. Always check the exact information on the original advertiser's website."
    },
    {
      q: "I own a property or I am an agent and want to remove my listing from vesta.si. How?",
      a: "We respect your wish. If you do not want your listings shown in our search engine, write to info@vesta.si with a link to the listing or the source. We will remove your listings within 48 hours."
    },
    {
      q: "How often do you refresh listing data?",
      a: "Our algorithms review and refresh listing sources multiple times a day, so new listings become visible quickly and expired or removed listings are cleared from our search results as soon as possible."
    }
  ],
};

const uiText = {
  sl: {
    back: '← Nazaj na začetno stran',
    title: 'Pogosta vprašanja',
    subtitle: 'Hitri odgovori o delovanju portala vesta.si.',
    contact: 'Niste našli odgovora na svoje vprašanje? Pišite nam na',
    contactEnd: 'in odgovorili vam bomo.',
  },
  en: {
    back: '← Back to home',
    title: 'Frequently asked questions',
    subtitle: 'Quick answers about how vesta.si works.',
    contact: "Didn't find the answer to your question? Write to us at",
    contactEnd: 'and we will reply.',
  },
};

export default function FAQ() {
  const { language } = useLanguage();
  const faqs = faqData[language];
  const ui = uiText[language];

  return (
    <div className="bg-paper px-6 py-12 lg:px-8">
      <div className="mx-auto max-w-[760px] rounded-[16px] border border-line bg-surface p-6 sm:p-10 text-ink">

        <Link href="/" className="text-[13px] font-medium text-accent hover:underline">
          {ui.back}
        </Link>

        <h1 className="mb-1 mt-4 text-[28px] font-semibold tracking-[-0.015em] text-ink">
          {ui.title}
        </h1>
        <p className="mb-8 text-[14px] text-ink2">
          {ui.subtitle}
        </p>

        <div className="space-y-2.5">
          {faqs.map((faq, index) => (
            <details
              key={index}
              className="group rounded-[10px] border border-line bg-paper transition-colors open:border-line-strong"
            >
              <summary className="flex cursor-pointer list-none select-none items-center justify-between gap-3 p-4 text-[15px] font-medium text-ink">
                <span>{faq.q}</span>
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-ink3 transition-transform duration-150 group-open:rotate-180"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </summary>

              <div className="border-t border-line px-4 pb-4 pt-3 text-[14px] leading-relaxed text-ink2">
                {faq.a}
              </div>
            </details>
          ))}
        </div>

        <div className="mt-10 rounded-[10px] border border-line bg-paper p-5 text-center">
          <p className="text-[13px] leading-relaxed text-ink2">
            {ui.contact} <a href="mailto:info@vesta.si" className="font-medium text-accent hover:underline">info@vesta.si</a> {ui.contactEnd}
          </p>
        </div>

      </div>
    </div>
  );
}
