"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from './LanguageContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faChevronDown,
  faHeart,
  faMapMarkerAlt,
} from '@fortawesome/free-solid-svg-icons';

interface Property {
  id: string;
  title: string;
  location: string;
  city: 'Ljubljana' | 'Maribor' | 'Koper' | 'Kranj' | 'Celje';
  price: number;
  priceUnit: 'total' | 'per_m2';
  totalPrice: number;
  area: number;
  rooms: number;
  year: number;
  image: string;
  link?: string | null; // Povezava do izvorne strani agencije v bazi podatkov
  site?: string | null;
  badgeType: 'emerald' | 'slate' | 'amber' | 'indigo';
  badgeText: string;
  isPremium?: boolean;
  filterTag: 'novogradnje' | '24h' | 'premium' | 'rabljeno';
  type: 'stanovanje' | 'hisa' | 'poslovni' | 'vikend';
  weight: number;
}

interface TypeStats {
  poslovni: number;
  zemljisca: number;
  hise: number;
  stanovanja: number;
}

interface ActionStats {
  [key: string]: { prodaja: number; oddaja: number };
}

const translations = {
  sl: {
    portalLabel: 'Nepremičninski iskalnik',
    heroTitle1: 'Slovenski nepremičninski oglasi',
    heroTitle2: 'na enem mestu.',
    heroDesc: 'Stanovanja, hiše, zemljišča in poslovni prostori iz agencijskih strani po Sloveniji. Iskalnik vas pelje neposredno na izvorni oglas.',
    previewLabel: 'Primer prikaza',
    previewIndex: 'vesta.si / iskalnik',
    previewPlace: 'Ljubljana · Center',
    previewTitle: '3-sobno stanovanje, 68 m²',
    previewMeta1: '68 m²',
    previewMeta2: '3 sobe',
    previewMeta3: '4.250 €/m²',
    previewPrice: '289.000 €',
    previewPlan: 'Tloris stanovanja',
    previewRoom1: 'Dnevni prostor',
    previewRoom2: 'Spalnica',
    previewRoom3: 'Kuhinja',
    previewRoom4: 'Kopalnica',
    previewSource: 'Vir: agencijska stran',
    previewOpen: 'Odpre izvorni oglas',
    step1: 'Zberemo javne oglase z agencijskih strani',
    step2: 'Združimo jih in odstranimo podvojene',
    step3: 'Klik vas pelje na izvorni oglas',
    activeAds: 'Aktivni oglasi',
    newbuilds: 'Novogradnje',
    locations: 'Lokacije',
    propertyLocation: 'Lokacija nepremičnine',
    allSlovenia: 'Vsa Slovenija',
    rooms: 'Število sob',
    priceRange: 'Cenovni okvir (€)',
    minPrice: 'Min cena',
    maxPrice: 'Max cena',
    searchBtn: 'Poišči nepremičnine',
    apartment: 'Stanovanje',
    house: 'Hiša',
    commercial: 'Poslovni prostor',
    weekend: 'Vikend',
    categoryLabel: 'Kategorije',
    categoryTitle: 'Poiščite ponudbo po vrsti nepremičnine',
    poslovni: 'Poslovni prostori',
    zemljisca: 'Zemljišča',
    hise: 'Hiše',
    stanovanja: 'Stanovanja',
    forSale: 'Prodaja',
    forRent: 'Oddaja',
    premiumLabel: 'Premium',
    premiumTitle: 'Najnovejši premium oglasi',
    loading: 'Nalagam oglase ...',
    noListings: 'Oglasi trenutno niso na voljo.',
    noListingsSub: 'Vir podatkov se ni odzval. Poskusite znova pozneje.',
    details: 'Podrobnosti',
    showAll: 'Vsi oglasi',
    newbuild: 'Novogradnja',
    saved: 'Shranjeno',
    save: 'Shrani oglas',
    notAvailable: 'Ni podatka',
  },
  en: {
    portalLabel: 'Property search engine',
    heroTitle1: 'Slovenian property listings',
    heroTitle2: 'in one place.',
    heroDesc: 'Apartments, houses, land and commercial spaces from agency sites across Slovenia. The search sends you straight to the original listing.',
    previewLabel: 'Example view',
    previewIndex: 'vesta.si / search',
    previewPlace: 'Ljubljana · Center',
    previewTitle: '3-room apartment, 68 m²',
    previewMeta1: '68 m²',
    previewMeta2: '3 rooms',
    previewMeta3: '4.250 €/m²',
    previewPrice: '289.000 €',
    previewPlan: 'Apartment floor plan',
    previewRoom1: 'Living room',
    previewRoom2: 'Bedroom',
    previewRoom3: 'Kitchen',
    previewRoom4: 'Bathroom',
    previewSource: 'Source: agency site',
    previewOpen: 'Opens the original listing',
    step1: 'We collect public listings from agency sites',
    step2: 'We merge them and remove duplicates',
    step3: 'A click takes you to the original listing',
    activeAds: 'Active listings',
    newbuilds: 'New builds',
    locations: 'Locations',
    propertyLocation: 'Location',
    allSlovenia: 'All of Slovenia',
    rooms: 'Rooms',
    priceRange: 'Price range (€)',
    minPrice: 'Min price',
    maxPrice: 'Max price',
    searchBtn: 'Search properties',
    apartment: 'Apartment',
    house: 'House',
    commercial: 'Commercial space',
    weekend: 'Weekend house',
    categoryLabel: 'Categories',
    categoryTitle: 'Find listings by property type',
    poslovni: 'Commercial units',
    zemljisca: 'Land',
    hise: 'Houses',
    stanovanja: 'Apartments',
    forSale: 'For sale',
    forRent: 'For rent',
    premiumLabel: 'Premium',
    premiumTitle: 'Latest premium listings',
    loading: 'Loading listings ...',
    noListings: 'Listings are not available right now.',
    noListingsSub: 'The data source did not respond. Try again later.',
    details: 'Details',
    showAll: 'All listings',
    newbuild: 'New build',
    saved: 'Saved',
    save: 'Save listing',
    notAvailable: 'Not available',
  },
};

function roomsText(count: number, language: 'sl' | 'en'): string {
  if (language === 'en') return `${count} ${count === 1 ? 'room' : 'rooms'}`;
  if (count === 1) return '1 soba';
  if (count === 2) return '2 sobi';
  if (count === 3 || count === 4) return `${count} sobe`;
  return `${count} sob`;
}

function formatPrice(property: Property): string {
  const value = Number(property.price).toLocaleString('sl-SI');
  if (property.priceUnit === 'per_m2') return `${value} €/m²`;
  return `${value} €`;
}

function formatPerM2(property: Property): string {
  if (property.priceUnit === 'per_m2') return `${Number(property.price).toLocaleString('sl-SI')} €/m²`;
  if (!property.area) return '—';
  return `${Math.round(property.price / property.area).toLocaleString('sl-SI')} €/m²`;
}

export default function EstateMS() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = translations[language];

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [typeCounts, setTypeCounts] = useState<TypeStats>({ poslovni: 0, zemljisca: 0, hise: 0, stanovanja: 0 });
  const [actionCounts, setActionCounts] = useState<ActionStats>({});
  const [activeAdsCount, setActiveAdsCount] = useState<number>(0);
  const [newbuildCount, setNewbuildCount] = useState<number>(0);
  const [regionsCount, setRegionsCount] = useState<number>(0);
  const [statsUnavailable, setStatsUnavailable] = useState<boolean>(false);

  // Iskalna stanja
  const [searchType, setSearchType] = useState<string>('stanovanje');
  const [searchLocation, setSearchLocation] = useState<string>('');
  const [searchMinPrice, setSearchMinPrice] = useState<string>('');
  const [searchMaxPrice, setSearchMaxPrice] = useState<string>('');
  const [selectedRooms, setSelectedRooms] = useState<number | null>(null);

  useEffect(() => {
    const fetchTopProperties = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/properties?limit=6&orderBy=weight_desc&view=home');
        if (!response.ok) throw new Error('Napaka pri pridobivanju podatkov');
        const data = await response.json();
        setProperties((data || []).filter((p: Property) => p && p.id && p.title));
      } catch (error) {
        console.error("Ni bilo mogoče naložiti oglasov iz baze:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTopProperties();
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/properties?view=stats');
        if (!response.ok) throw new Error('Napaka pri pridobivanju statistike');
        const data = await response.json();
        setActiveAdsCount(Number(data.activeAdsCount) || 0);
        setNewbuildCount(Number(data.newbuildCount) || 0);
        setRegionsCount(Number(data.uniqueLocationsCount) || 0);
        setTypeCounts(data.typeCounts || { poslovni: 0, zemljisca: 0, hise: 0, stanovanja: 0 });
        setActionCounts(data.actionCounts || {});
      } catch (error) {
        setStatsUnavailable(true);
        console.error("Ni bilo mogoče naložiti statistike:", error);
      }
    };
    fetchStats();
  }, []);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => prev.includes(id) ? prev.filter((favId) => favId !== id) : [...prev, id]);
  };

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchType) params.set('type', searchType);
    if (searchLocation) params.set('location', searchLocation);
    if (searchMinPrice) params.set('minPrice', searchMinPrice);
    if (searchMaxPrice) params.set('maxPrice', searchMaxPrice);
    if (selectedRooms) params.set('rooms', selectedRooms.toString());
    router.push(`/search?${params.toString()}`);
  };

  const categoryItems = [
    { key: 'poslovni', label: t.poslovni },
    { key: 'zemljisca', label: t.zemljisca },
    { key: 'hise', label: t.hise },
    { key: 'stanovanja', label: t.stanovanja },
  ];

  const searchTypeOptions = [
    { id: 'stanovanje', label: t.apartment },
    { id: 'hisa', label: t.house },
    { id: 'poslovni', label: t.commercial },
    { id: 'vikend', label: t.weekend },
  ];

  const statValue = (value: number) =>
    statsUnavailable ? '—' : value.toLocaleString('sl-SI');

  return (
    <div className="bg-paper text-ink">

      {/* ── HERO SECTION ── */}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-10 px-6 py-12 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">

          <div className="flex flex-col lg:col-span-5">
            <div className="mb-5 flex items-center gap-2">
              <span aria-hidden="true" className="block h-1.5 w-1.5 bg-accent-bright" />
              <span className="text-[13px] font-medium text-ink2">{t.portalLabel}</span>
            </div>

            <h1 className="mb-4 text-[32px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[38px] lg:text-[42px]">
              {t.heroTitle1}{' '}
              <span className="text-accent">{t.heroTitle2}</span>
            </h1>

            <p className="mb-8 max-w-md text-[15px] leading-relaxed text-ink2">
              {t.heroDesc}
            </p>

            {/* Search card */}
            <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
              <div className="mb-5 grid grid-cols-4 gap-1 rounded-lg border border-line bg-raised p-1">
                {searchTypeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={searchType === opt.id}
                    onClick={() => setSearchType(opt.id)}
                    className={`cursor-pointer rounded-md px-2 py-2 text-[12px] font-medium transition-colors sm:text-[13px] ${
                      searchType === opt.id
                        ? 'border border-line-strong bg-surface text-ink'
                        : 'border border-transparent text-ink2 hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="home-location" className="mb-1.5 block text-[12px] font-medium text-ink2">{t.propertyLocation}</label>
                  <div className="relative">
                    <select
                      id="home-location"
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                      className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-line bg-paper px-3 pr-9 text-sm text-ink outline-none transition-colors focus:border-accent-bright"
                    >
                      <option value="">{t.allSlovenia}</option>
                      <option value="Ljubljana">Ljubljana</option>
                      <option value="Maribor">Maribor</option>
                      <option value="Koper">Koper</option>
                      <option value="Kranj">Kranj</option>
                      <option value="Celje">Celje</option>
                    </select>
                    <FontAwesomeIcon icon={faChevronDown} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink3" />
                  </div>
                </div>

                <fieldset>
                  <legend className="mb-1.5 block text-[12px] font-medium text-ink2">{t.rooms}</legend>
                  <div className="grid h-10 grid-cols-5 gap-1 rounded-lg border border-line bg-raised p-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={selectedRooms === num}
                        onClick={() => setSelectedRooms(selectedRooms === num ? null : num)}
                        className={`cursor-pointer rounded-md text-[13px] font-medium tabular-nums transition-colors ${
                          selectedRooms === num
                            ? 'border border-line-strong bg-surface text-ink'
                            : 'border border-transparent text-ink2 hover:text-ink'
                        }`}
                      >
                        {num === 5 ? '5+' : num}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>

              <div className="mb-5">
                <span className="mb-1.5 block text-[12px] font-medium text-ink2">{t.priceRange}</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    aria-label={t.minPrice}
                    placeholder={t.minPrice}
                    value={searchMinPrice}
                    onChange={(e) => setSearchMinPrice(e.target.value)}
                    className="h-10 w-full rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors placeholder:text-ink3 focus:border-accent-bright"
                  />
                  <input
                    type="number"
                    aria-label={t.maxPrice}
                    placeholder={t.maxPrice}
                    value={searchMaxPrice}
                    onChange={(e) => setSearchMaxPrice(e.target.value)}
                    className="h-10 w-full rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors placeholder:text-ink3 focus:border-accent-bright"
                  />
                </div>
              </div>

              <button
                onClick={handleSearch}
                className="h-11 w-full cursor-pointer rounded-lg bg-accent-solid text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90 active:scale-[0.995]"
              >
                {t.searchBtn}
              </button>
            </div>

            {/* Stats */}
            <div className="mt-8 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
              <div>
                <div className="text-[24px] font-medium leading-none tracking-tight tabular-nums text-ink">{statValue(activeAdsCount)}</div>
                <div className="mt-1.5 text-[12px] text-ink3">{t.activeAds}</div>
              </div>
              <div>
                <div className="text-[24px] font-medium leading-none tracking-tight tabular-nums text-ink">{statValue(newbuildCount)}</div>
                <div className="mt-1.5 text-[12px] text-ink3">{t.newbuilds}</div>
              </div>
              <div>
                <div className="text-[24px] font-medium leading-none tracking-tight tabular-nums text-ink">{statValue(regionsCount)}</div>
                <div className="mt-1.5 text-[12px] text-ink3">{t.locations}</div>
              </div>
            </div>
          </div>

          {/* Product preview, built in code */}
          <div className="flex flex-col self-start rounded-[16px] border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-2 font-mono text-[12px] text-ink3">
                <span aria-hidden="true" className="block h-1.5 w-1.5 bg-accent-bright" />
                {t.previewIndex}
              </div>
              <span className="text-[11px] text-ink3">{t.previewLabel}</span>
            </div>

            <div className="flex flex-col gap-4 rounded-[10px] border border-line bg-paper p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-ink3">
                <span>{t.previewPlan}</span>
                <span className="tabular-nums">{t.previewMeta1}</span>
              </div>

              <svg viewBox="0 0 320 132" className="h-32 w-full text-ink3 sm:h-36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1">
                <rect x="4" y="4" width="312" height="124" className="stroke-line-strong" />
                <line x1="196" y1="4" x2="196" y2="128" />
                <line x1="4" y1="76" x2="196" y2="76" />
                <line x1="196" y1="64" x2="316" y2="64" />
                <line x1="100" y1="76" x2="100" y2="128" />
                <path d="M 100 104 a 12 12 0 0 1 12 12" className="stroke-accent-bright" />
                <path d="M 178 76 a 12 12 0 0 0 -12 -12" />
                <rect x="208" y="14" width="10" height="10" className="stroke-none fill-accent-bright" />
                <text x="16" y="44" fill="currentColor" stroke="none" fontSize="8">{t.previewRoom1}</text>
                <text x="16" y="108" fill="currentColor" stroke="none" fontSize="8">{t.previewRoom3}</text>
                <text x="112" y="108" fill="currentColor" stroke="none" fontSize="8">{t.previewRoom4}</text>
                <text x="208" y="46" fill="currentColor" stroke="none" fontSize="8">{t.previewRoom2}</text>
              </svg>

              <div className="flex items-start justify-between gap-4 border-t border-line pt-4">
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-1.5 text-[12px] text-accent">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="h-3 w-3 text-ink3" />
                    {t.previewPlace}
                  </div>
                  <h2 className="text-[16px] font-medium leading-snug text-ink sm:text-[18px]">{t.previewTitle}</h2>
                </div>
                <div className="shrink-0 text-right text-[18px] font-semibold leading-none tracking-tight tabular-nums text-ink sm:text-[20px]">
                  {t.previewPrice}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[12px] tabular-nums text-ink2">
                <span>{t.previewMeta1}</span>
                <span>{t.previewMeta2}</span>
                <span>{t.previewMeta3}</span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent-bright" />
                  {t.forSale}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {[
                ['01', t.step1],
                ['02', t.step2],
                ['03', t.step3],
              ].map(([num, label]) => (
                <div key={num} className="flex items-baseline gap-3 text-[13px] text-ink2">
                  <span className="font-mono text-[11px] tabular-nums text-ink3">{num}</span>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-[12px] text-ink3">
              <span>{t.previewSource}</span>
              <span className="flex items-center gap-1.5 text-ink2">
                {t.previewOpen}
                <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-ink3" />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── KATEGORIJE TRGA ── */}
      <section id="type-offers" className="mx-auto max-w-[1280px] scroll-mt-20 px-6 py-14 lg:px-8 lg:py-20">
        <div className="mb-2 flex items-center gap-2">
          <span aria-hidden="true" className="block h-1.5 w-1.5 bg-accent-bright" />
          <span className="text-[13px] font-medium text-ink2">{t.categoryLabel}</span>
        </div>
        <h2 className="mb-8 text-[26px] font-semibold tracking-[-0.015em] text-ink sm:text-[32px]">{t.categoryTitle}</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categoryItems.map((item) => {
            const typeMap: Record<string, string> = { poslovni: 'poslovni', zemljisca: 'zemljisce', hise: 'hisa', stanovanja: 'stanovanje' };
            const typeParam = typeMap[item.key] ?? '';
            const total = statsUnavailable ? '—' : (typeCounts[item.key as keyof TypeStats] || 0).toLocaleString('sl-SI');
            const saleCount = statsUnavailable ? '—' : (actionCounts[item.key]?.prodaja ?? 0).toLocaleString('sl-SI');
            const rentCount = statsUnavailable ? '—' : (actionCounts[item.key]?.oddaja ?? 0).toLocaleString('sl-SI');
            return (
              <div key={item.key} className="flex flex-col justify-between rounded-[12px] border border-line bg-surface p-5 transition-colors hover:border-line-strong">
                <Link href={`/search?type=${typeParam}`} className="mb-6 block">
                  <div className="text-[30px] font-medium leading-none tracking-tight tabular-nums text-ink">{total}</div>
                  <div className="mt-2 text-[14px] font-medium text-ink2">{item.label}</div>
                </Link>
                <div className="flex items-center gap-5 border-t border-line pt-3 text-[13px]">
                  <Link href={`/search?type=${typeParam}&action=prodaja`} className="text-ink2 transition-colors hover:text-ink">
                    {t.forSale} <span className="tabular-nums text-ink3">{saleCount}</span>
                  </Link>
                  <Link href={`/search?type=${typeParam}&action=oddaja`} className="text-ink2 transition-colors hover:text-ink">
                    {t.forRent} <span className="tabular-nums text-ink3">{rentCount}</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── PROPERTY GRID ── */}
      <section className="mx-auto max-w-[1280px] scroll-mt-20 px-6 pb-16 lg:px-8 lg:pb-20" id="listings">
        <div className="mb-2 flex items-center gap-2">
          <span aria-hidden="true" className="block h-1.5 w-1.5 bg-accent-bright" />
          <span className="text-[13px] font-medium text-ink2">{t.premiumLabel}</span>
        </div>
        <h2 className="mb-8 text-[26px] font-semibold tracking-[-0.015em] text-ink sm:text-[32px]">{t.premiumTitle}</h2>

        {loading ? (
          <div>
            <p className="sr-only">{t.loading}</p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="overflow-hidden rounded-[12px] border border-line bg-surface">
                  <div className="aspect-[16/10] bg-raised" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-1/3 rounded bg-raised" />
                    <div className="h-4 w-4/5 rounded bg-raised" />
                    <div className="h-3 w-1/2 rounded bg-raised" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : properties.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-line-strong px-6 py-14 text-center">
            <p className="text-[15px] font-medium text-ink">{t.noListings}</p>
            <p className="mt-1 text-[13px] text-ink2">{t.noListingsSub}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => {
                const isLiked = favorites.includes(property.id);
                const destinationUrl = property.link || "/search";
                const isExternal = !!property.link;
                return (
                  <article
                    key={property.id}
                    className="group flex flex-col overflow-hidden rounded-[12px] border border-line bg-surface transition-colors hover:border-line-strong"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-raised">
                      {property.image && (
                        <Image
                          src={property.image}
                          alt={property.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover"
                        />
                      )}
                      <button
                        onClick={(e) => toggleFavorite(property.id, e)}
                        aria-label={isLiked ? t.saved : t.save}
                        aria-pressed={isLiked}
                        className={`absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface transition-colors hover:bg-raised ${
                          isLiked ? 'text-accent' : 'text-ink3'
                        }`}
                      >
                        <FontAwesomeIcon icon={faHeart} className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-accent">
                        <FontAwesomeIcon icon={faMapMarkerAlt} className="h-3 w-3 text-ink3" />
                        {property.location}
                      </div>
                      <h3 className="mb-4 line-clamp-2 min-h-[44px] text-[16px] font-medium leading-snug text-ink">
                        {property.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[12px] text-ink2">
                        <span className="tabular-nums">{property.area} m²</span>
                        <span className="tabular-nums">{formatPerM2(property)}</span>
                        <span className="tabular-nums">{roomsText(property.rooms, language)}</span>
                        {property.filterTag === 'novogradnje' && (
                          <span className="flex items-center gap-1.5 text-ink2">
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-moss" />
                            {t.newbuild}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-1 items-end justify-between gap-3 border-t border-line pt-4">
                        <div className="text-[20px] font-semibold leading-none tracking-tight tabular-nums text-ink">{formatPrice(property)}</div>
                        <a
                          href={destinationUrl}
                          target={isExternal ? "_blank" : "_self"}
                          rel={isExternal ? "noopener noreferrer" : undefined}
                          className="flex items-center gap-1.5 text-[13px] font-medium text-accent transition-colors hover:underline"
                        >
                          {t.details}
                          <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-10 flex justify-center">
              <Link
                href="/search"
                className="rounded-lg border border-line-strong px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-raised"
              >
                {t.showAll}
              </Link>
            </div>
          </>
        )}
      </section>

      {/* Anchors for About and FAQ sections */}
      <section id="about" className="mx-auto max-w-[1280px] px-6 lg:px-8" />
      <section id="faq" className="mx-auto max-w-[1280px] px-6 lg:px-8" />

    </div>
  );
}
