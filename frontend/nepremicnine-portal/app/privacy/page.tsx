import Link from 'next/link';

export default function PrivacyPolicy() {
  return (
    <div className="bg-paper px-6 py-12 lg:px-8">
      <div className="max-w-[760px] mx-auto bg-surface p-6 sm:p-10 rounded-[16px] border border-line text-ink2">

        <Link href="/" className="text-[13px] text-accent hover:underline font-medium">
          ← Nazaj na začetno stran
        </Link>

        <h1 className="text-[28px] font-semibold tracking-[-0.015em] text-ink mt-4 mb-2">
          Pravilnik o zasebnosti (Privacy Policy)
        </h1>
        <p className="text-[13px] text-ink3 mb-8">
          Zadnja posodobitev: {new Date().toLocaleDateString('sl-SI')}
        </p>

        <section className="space-y-4">
          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">1. Splošne informacije</h2>
            <p className="text-[15px] leading-[1.7]">
              Upravljavec spletnega mesta <strong>vesta.si</strong> (v nadaljevanju: &quot;Portal&quot;) spoštuje vašo zasebnost in se zavezuje k varovanju osebnih podatkov v skladu s slovensko zakonodajo (ZVOP-2) in Splošno uredbo EU o varstvu podatkov (GDPR). Ta pravilnik pojasnjuje, kako Portal ravna s podatki med vašim obiskom.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">2. Katere podatke zbiramo in zakaj?</h2>
            <p className="text-[15px] leading-[1.7] mb-3">
              vesta.si deluje kot informacijski iskalnik in <strong>ne zahteva registracije uporabnikov</strong>. To pomeni, da med obiskom ne zbiramo vašega imena, priimka, telefonske številke, domačega naslova ali elektronske pošte.
            </p>
            <div className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line space-y-2 text-ink2">
              <p className="font-semibold text-ink">Zbiramo le naslednje tehnične podatke:</p>
              <ul className="list-disc list-inside space-y-1 text-[14px] text-ink2">
                <li><strong>Log datoteke strežnika:</strong> IP naslov (anonimiziran), vrsta brskalnika, operacijski sistem, čas dostopa in podstrani, ki jih obiščete. Ti podatki se zbirajo avtomatsko za zagotavljanje varnosti strežnika in preprečevanje zlorab (npr. DDoS napadov).</li>
                <li><strong>Anonimna analitika:</strong> Spremljamo splošno obiskanost spletne strani (npr. koliko ljudi si ogleda določeno regijo), pri čemer so vsi podatki popolnoma združeni (agregirani) in vas ni mogoče osebno identificirati.</li>
              </ul>
            </div>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">3. Osebni podatki znotraj nepremičninskih oglasov</h2>
            <p className="text-[15px] leading-[1.7] mb-2">
              Ker Portal avtomatizirano indeksira javno dostopne nepremičninske oglase, se lahko v opisih oglasov ali kontaktnih podatkih pojavijo imena, telefonske številke ali elektronski naslovi kontaktnih oseb oziroma agentov, ki so jih <strong>oglaševalci sami javno objavili</strong> na izvornih straneh.
            </p>
            <p className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line text-ink2">
              <strong>Pomembno:</strong> Portal teh podatkov ne uporablja za lastne namene, jih ne obdeluje, ne shranjuje v samostojne zbirke osebnih podatkov in jih ne posreduje tretjim osebam. Prikazani so izključno z namenom pravilne preusmeritve kupca k izvornemu ponudniku oglasov.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">4. Piškotki (Cookies)</h2>
            <p className="text-[15px] leading-[1.7]">
              Portal uporablja le nujno potrebne sistemske piškotke, ki so potrebni za nemoteno tehnično delovanje spletnega mesta (npr. shranjevanje vaše izbire med temnim in svetlim načinom ali filtrirnih nastavitev za čas trajanja seje). Ne uporabljamo invazivnih piškotkov za sledenje vašim navadam na drugih spletnih straneh ali za ciljano oglaševanje tretjih oseb.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">5. Vaše pravice (GDPR)</h2>
            <p className="text-[15px] leading-[1.7] mb-2">
              Skladno z GDPR imate pravico do dostopa, popravka, izbrisa ali omejitve obdelave podatkov. 
            </p>
            <p className="text-[14px] leading-relaxed bg-paper p-4 rounded-[10px] border border-line text-ink2">
              Če ste nepremičninski agent ali zasebni oglaševalec in opazite, da so vaši kontaktni podatki (ki so bili prepisani iz javnega oglasa) prikazani na našem Portalu, vi pa tega ne želite, nam pišite na: <span className="text-accent underline font-semibold">info@vesta.si</span>. Vaše kontaktne podatke ali oglas bomo nemudoma in trajno izbrisali iz našega sistema.
            </p>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold text-ink mb-2">6. Spremembe pravilnika o zasebnosti</h2>
            <p className="text-[15px] leading-[1.7]">
              Upravljavec si pridržuje pravico do posodobitve tega Pravilnika o zasebnosti. Vsaka sprememba bo objavljena na tej podstrani z navedbo datuma zadnje posodobitve.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
