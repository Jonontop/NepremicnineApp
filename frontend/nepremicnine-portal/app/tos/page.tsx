'use client';

import Link from 'next/link';
import { useLanguage } from '../LanguageContext';

const LAST_UPDATED = '27. 12. 2026';

const content = {
  sl: {
    back: '← Nazaj na začetno stran',
    title: 'Splošni pogoji uporabe (TOS)',
    updated: `Zadnja posodobitev: ${LAST_UPDATED}`,
    s1h: '1. Splošne določbe in opis storitve',
    s1p1: (
      <>
        Spletno mesto <strong>vesta.si</strong> (v nadaljevanju: &quot;Portal&quot;) deluje izključno kot tehnološki ponudnik in informacijski agregator nepremičninskih oglasov v Sloveniji. Uporabnikom omogočamo iskanje, pregled in primerjavo javno dostopnih podatkov na enem mestu.
      </>
    ),
    s1p2: 'Z uporabo tega Portala uporabnik potrjuje, da je seznanjen s temi Splošnimi pogoji, se z njimi strinja in jih v celoti sprejema.',
    s2h: '2. Omejitev odgovornosti (ZURE)',
    s2p1: (
      <>
        <strong>Pomembno opozorilo:</strong> vesta.si ni nepremičninska družba, ne opravlja storitev nepremičninskega posredovanja in ne nastopa kot posrednik pri prometu z nepremičninami.
      </>
    ),
    s2p2: 'Vsi podatki (cene, kvadrature, lokacije, opisi in energetski kazalniki skladno z ZURE), prikazani na tej platformi, so pridobljeni iz tretjih virov s pomočjo avtomatiziranega indeksiranja javno dostopnih spletnih mest.',
    s2p3: 'Portal ne jamči za točnost, resničnost, ažurnost ali zakonitost teh podatkov. Vse informacije so zgolj informativne narave. Za uradne informacije in preverjanje podatkov pred sklenitvijo pravnih poslov vedno obiščite izvorni oglas ponudnika.',
    s3h: '3. Preusmerjanje uporabnikov in zunanje povezave',
    s3p: 'Za zagotavljanje celovitih informacij in generiranje prometa izvornim oglaševalcem Portal uporabnike preko zunanjih povezav preusmerja neposredno na spletna mesta izvornih ponudnikov oglasov. Upravljavec nima vpliva na vsebino, dostopnost ali varnost zunanjih spletnih mest in zanjo ne odgovarja.',
    s4h: '4. Avtorske pravice in intelektualna lastnina',
    s4p1: 'Vse blagovne znamke, logotipi, opisi oglasov ter slikovno gradivo, ki so indeksirani iz zunanjih virov, ostajajo v izključni lasti njihovih zakonitih lastnikov (nepremičninskih agencij, portalov oziroma fizičnih oseb).',
    s4p2: 'Portal ne shranjuje slikovnega gradiva na lastnih strežnikih, temveč le tehnično prikazuje povezave (hotlinking) do izvornih slik z namenom izboljšanja uporabniške izkušnje. Kakršnokoli kopiranje ali nadaljnja komercialna uporaba teh podatkov s strani tretjih oseb je strogo prepovedana.',
    s5h: '5. Protokol za odstranitev vsebine (Notice and Take-Down)',
    s5p1: 'Upravljavec Portala deluje v dobri veri in spoštuje pravice intelektualne lastnine ter poslovne interese vseh nepremičninskih družb.',
    s5p2: (
      <>
        Če ste lastnik avtorskih pravic ali zakoniti zastopnik nepremičninske družbe in ne želite, da se vaši javni oglasni viri indeksirajo na Portalu vesta.si, nam pišite na elektronski naslov: <span className="text-accent underline">info@vesta.si</span>.
      </>
    ),
    s5p3: 'Upravljavec se zavezuje, da bo upravičene zahteve obravnaval prednostno in sporne oglase oziroma celotne vire odstranil iz sistema najkasneje v roku 48 ur od prejema obvestila.',
    s6h: '6. Varstvo podatkov in veljavno pravo',
    s6p1: 'Portal vesta.si ne zbira in ne obdeluje osebnih podatkov obiskovalcev, razen anonimnih tehničnih podatkov za delovanje seje in analitiko obiska.',
    s6p2: 'Za vse spore, ki bi izvirali iz uporabe tega Portala, se uporablja slovensko pravo, za reševanje morebitnih sporov pa je pristojno sodišče v Republiki Sloveniji.',
  },
  en: {
    back: '← Back to home',
    title: 'Terms of Service (TOS)',
    updated: `Last updated: ${LAST_UPDATED}`,
    s1h: '1. General provisions and service description',
    s1p1: (
      <>
        The website <strong>vesta.si</strong> (the &quot;Portal&quot;) operates only as a technology provider and information aggregator of real estate listings in Slovenia. It lets users search, view and compare publicly available data in one place.
      </>
    ),
    s1p2: 'By using this Portal, the user confirms that they have read these Terms of Service, agree with them and accept them in full.',
    s2h: '2. Limitation of liability (ZURE)',
    s2p1: (
      <>
        <strong>Important notice:</strong> vesta.si is not a real estate company, does not provide real estate agency services and does not act as an agent in real estate transactions.
      </>
    ),
    s2p2: 'All data (prices, floor areas, locations, descriptions and energy indicators under ZURE) shown on this platform comes from third-party sources through automated indexing of publicly available websites.',
    s2p3: 'The Portal does not guarantee the accuracy, truthfulness, currency or lawfulness of this data. All information is for information only. For official information and to verify data before any legal transaction, always visit the original listing on the provider site.',
    s3h: '3. Redirects and external links',
    s3p: 'To give complete information and send traffic to original advertisers, the Portal redirects users through external links directly to the websites of the original listing providers. The operator has no control over the content, availability or safety of external websites and is not responsible for them.',
    s4h: '4. Copyright and intellectual property',
    s4p1: 'All trademarks, logos, listing descriptions and images indexed from external sources remain the exclusive property of their lawful owners (real estate agencies, portals or individuals).',
    s4p2: 'The Portal does not store images on its own servers. It only technically shows links (hotlinking) to the original images to improve the user experience. Any copying or further commercial use of this data by third parties is strictly prohibited.',
    s5h: '5. Notice and Take-Down procedure',
    s5p1: 'The operator of the Portal acts in good faith and respects the intellectual property rights and business interests of all real estate companies.',
    s5p2: (
      <>
        If you are a copyright owner or a legal representative of a real estate company and do not want your public listing sources indexed on the vesta.si Portal, write to: <span className="text-accent underline">info@vesta.si</span>.
      </>
    ),
    s5p3: 'The operator will handle justified requests as a priority and remove the disputed listings or whole sources from the system within 48 hours of receiving the notice.',
    s6h: '6. Data protection and applicable law',
    s6p1: 'The vesta.si Portal does not collect or process personal data of visitors, except anonymous technical data for session operation and visit analytics.',
    s6p2: 'Slovenian law applies to all disputes arising from the use of this Portal. The court in the Republic of Slovenia has jurisdiction over any disputes.',
  },
};

export default function TermsOfService() {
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
            <p className="text-[15px] leading-[1.7] mb-2">{t.s1p1}</p>
            <p className="text-[15px] leading-[1.7]">{t.s1p2}</p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s2h}</h2>
            <div className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line space-y-2 text-ink2">
              <p>{t.s2p1}</p>
              <p>{t.s2p2}</p>
              <p>{t.s2p3}</p>
            </div>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s3h}</h2>
            <p className="text-[15px] leading-[1.7]">{t.s3p}</p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s4h}</h2>
            <p className="text-[15px] leading-[1.7] mb-2">{t.s4p1}</p>
            <p className="text-[15px] leading-[1.7]">{t.s4p2}</p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s5h}</h2>
            <p className="text-[15px] leading-[1.7] mb-2">{t.s5p1}</p>
            <p className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line text-ink2">
              {t.s5p2}
            </p>
            <p className="text-[15px] leading-[1.7] mt-2">{t.s5p3}</p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">{t.s6h}</h2>
            <p className="text-[15px] leading-[1.7] mb-2">{t.s6p1}</p>
            <p className="text-[15px] leading-[1.7]">{t.s6p2}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
