"use client";

import { useEffect, useMemo, useState, Suspense } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '../LanguageContext';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding, faMapMarkerAlt,
  faRulerCombined, faTag,
  faEye, faChevronLeft, faChevronRight,
  faCalculator,
  faMoneyBill,
  faTimes,
  faExternalLinkAlt,
  faChevronDown,
  faList,
  faTableCellsLarge,
} from '@fortawesome/free-solid-svg-icons';


// ── TYPES ────────────────────────────────────────────────────────────────────
interface Listing {
  id: string | number;
  location: string;
  price: number | null;
  price_unit?: string | null;
  area: number | null;
  status: string;
  type?: string | null;
  site: string;
  link: string;
  image?: string;
  features?: string[];
  posodobljeno_ob?: string;
  weight?: number;
  novogradnja?: boolean;
}

// ── HELPERS ──────────────────────────────────────────────────────────────────
const REGION_KEYWORDS: Record<string, string[]> = {
  'Osrednjeslovenska': ['ljubljana', 'domžale', 'kamnik', 'grosuplje', 'litija', 'vrhnika', 'logatec', 'medvode', 'trzin', 'ig'],
  'Podravska': ['maribor', 'ptuj', 'slovenska bistrica', 'lenart', 'ormož', 'ruše'],
  'Savinjska': ['celje', 'žalec', 'velenje', 'laško', 'mozirje', 'šentjur', 'štore'],
  'Gorenjska': ['kranj', 'jesenice', 'radovljica', 'tržič', 'škofja loka', 'bled', 'bohinj'],
  'Obalno-kraška': ['koper', 'piran', 'izola', 'portorož', 'sežana', 'postojna'],
  'Dolenjska': ['novo mesto', 'trebnje', 'kočevje', 'črnomelj', 'metlika'],
  'Goriška': ['nova gorica', 'ajdovščina', 'idrija', 'tolmin'],
  'Koroška': ['slovenj gradec', 'ravne', 'dravograd', 'mežica'],
  'Zasavska': ['trbovlje', 'zagorje', 'hrastnik'],
  'Pomurska': ['murska sobota', 'lendava', 'gornja radgona'],
  'Posavska': ['krško', 'brežice', 'sevnica'],
  'Primorsko-notranjska': ['postojna', 'ilirska bistrica', 'pivka', 'cerknica'],
};

function getRegion(location: string): string {
  const loc = (location || '').toLowerCase();
  for (const [region, keywords] of Object.entries(REGION_KEYWORDS)) {
    if (keywords.some((k) => loc.includes(k))) return region;
  }
  return 'Ostalo';
}

function extractKraj(location: string): string {
  const part = (location || '').split(/[,\-–]/)[0].trim();
  return part.length > 0 ? part : location;
}

function mapTypeGroup(rawType: string | null | undefined): string {
  const t = (rawType || '').toLowerCase();
  if (t.includes('hiš') || t.includes('hi') || t.includes('house')) return 'hisa';
  if (t.includes('vikend')) return 'vikend';
  if (t.includes('poslov') || t.includes('office')) return 'poslovni';
  if (t.includes('zem') || t.includes('parcela') || t.includes('land')) return 'zemljisce';
  return 'stanovanje';
}

function roomsFromArea(area: number | null | undefined): number {
  const a = Number(area) || 0;
  if (a >= 120) return 5;
  if (a >= 90) return 4;
  if (a >= 60) return 3;
  if (a >= 35) return 2;
  return 1;
}

function roomsForListing(listing: Listing): number {
  const text = (listing.type || '').toLowerCase();
  if (text.includes('garsonjera') || text.includes('studio')) return 1;
  const match = text.match(/(\d+)[- ]?sob/);
  if (match) return Math.min(parseInt(match[1], 10), 5);
  return roomsFromArea(listing.area);
}

function isValidListing(l: Listing): boolean {
  if (!l.price || l.price <= 0) return false;
  if (!l.location || l.location.trim() === '' || l.location.trim().toLowerCase() === 'n/a') return false;
  return true;
}

function getPriceUnit(listing: Listing): 'total' | 'per_m2' {
  const unit = (listing.price_unit || '').toLowerCase();
  if (unit.includes('m2') || unit.includes('m²') || unit.includes('sqm')) return 'per_m2';
  const featureText = (listing.features || []).join(' ').toLowerCase();
  if (featureText.includes('€/m') || featureText.includes('eur/m') || featureText.includes('cena na m')) return 'per_m2';
  return 'total';
}

function getComparablePrice(listing: Listing): number | null {
  if (!listing.price || listing.price <= 0) return null;
  if (getPriceUnit(listing) === 'per_m2' && listing.area && listing.area > 0) {
    return Math.round(Number(listing.price) * Number(listing.area));
  }
  return Number(listing.price);
}

function formatListingPrice(listing: Listing, byAgreement = 'Po dogovoru'): string {
  if (!listing.price || listing.price <= 0) return byAgreement;
  const suffix = getPriceUnit(listing) === 'per_m2' ? ' €/m²' : ' €';
  return `${Number(listing.price).toLocaleString('sl-SI')}${suffix}`;
}

function formatPricePerM2(listing: Listing): string {
  if (!listing.price || !listing.area || listing.area <= 0) return '/';
  if (getPriceUnit(listing) === 'per_m2') {
    return `${Number(listing.price).toLocaleString('sl-SI')} €/m²`;
  }
  return `${Math.round(Number(listing.price) / Number(listing.area)).toLocaleString('sl-SI')} €/m²`;
}

// ── TRANSLATIONS ─────────────────────────────────────────────────────────────
const searchTranslations = {
  sl: {
    noLimit: 'Brez omejitve',
    price: 'Cena',
    listGrid: 'Mreža',
    listList: 'Seznam',
    listGridLabel: 'Prikaži kot mrežo',
    listListLabel: 'Prikaži kot seznam',
    actionLabel: 'Tip posla',
    all: 'Vse',
    forSale: 'Prodaja',
    forRent: 'Oddaja',
    typeLabel: 'Vrsta',
    allTypes: 'Vse vrste',
    apartment: 'Stanovanje',
    house: 'Hiša',
    commercial: 'Poslovni prostor',
    land: 'Zemljišče',
    weekend: 'Vikend',
    locationLabel: 'Kraj',
    allLocations: 'Vse lokacije',
    roomsLabel: 'Število sob',
    anyRooms: 'Vse',
    sortLabel: 'Razvrstitev',
    recommended: 'Priporočeno',
    newest: 'Najnovejši',
    priceAsc: 'Cena: naraščajoče',
    priceDesc: 'Cena: padajoče',
    areaDesc: 'Površina: največje',
    found: 'Najdeno',
    listings: 'oglasov',
    page: 'stran',
    noResults: 'Ni zadetkov za izbrane filtre.',
    resetFilters: 'Ponastavi filtre',
    unavailable: 'Oglasi se trenutno ne morejo naložiti.',
    unavailableSub: 'Vir podatkov se ni odzval. Poskusite znova pozneje.',
    noImage: 'Ni slike',
    viewListing: 'Oglej oglas',
    loading: 'Nalagam nepremičnine ...',
    // Modal
    approxLocation: 'Lokacija nepremičnine',
    locNote: 'Točna lokacija je navedena v izvornem oglasu.',
    area: 'Površina',
    sourceSite: 'Izvorna stran',
    advertisedPrice: 'Oglaševana tržna cena',
    pricePerM2: 'Izračun na m²',
    etnTitle: 'ETN analiza cone',
    computedNote: 'Izračun iz primerljivih oglasov',
    etnAvg: 'Povprečje primerljivih oglasov:',
    marketDev: 'Odstopanje od povprečja:',
    overpriced: 'nad povprečjem',
    underpriced: 'pod povprečjem',
    etnRef: 'Referenčna vrednost (ETN):',
    gursTax: 'Ocenjen GURS davčni temelj:',
    noEtnData: 'Ni dovolj podatkov o površini ali ceni za izračun ETN mikrolokacije.',
    openListing: 'Odpri izvorni oglas na',
    region: 'Regija',
    unknownAddress: 'Neznan naslov',
    unknownLocation: 'Neznana lokacija',
    property: 'Nepremičnina',
    sale: 'Prodaja',
    byAgreement: 'Po dogovoru',
  },
  en: {
    noLimit: 'No limit',
    price: 'Price',
    listGrid: 'Grid',
    listList: 'List',
    listGridLabel: 'Show as grid',
    listListLabel: 'Show as list',
    actionLabel: 'Deal type',
    all: 'All',
    forSale: 'For sale',
    forRent: 'For rent',
    typeLabel: 'Type',
    allTypes: 'All types',
    apartment: 'Apartment',
    house: 'House',
    commercial: 'Commercial',
    land: 'Land',
    weekend: 'Weekend house',
    locationLabel: 'Location',
    allLocations: 'All locations',
    roomsLabel: 'Rooms',
    anyRooms: 'Any',
    sortLabel: 'Sort by',
    recommended: 'Recommended',
    newest: 'Newest',
    priceAsc: 'Price: ascending',
    priceDesc: 'Price: descending',
    areaDesc: 'Area: largest',
    found: 'Found',
    listings: 'listings',
    page: 'page',
    noResults: 'No results for the selected filters.',
    resetFilters: 'Reset filters',
    unavailable: 'Listings cannot be loaded right now.',
    unavailableSub: 'The data source did not respond. Try again later.',
    noImage: 'No image',
    viewListing: 'View listing',
    loading: 'Loading listings ...',
    // Modal
    approxLocation: 'Property location',
    locNote: 'The exact address is shown in the original listing.',
    area: 'Area',
    sourceSite: 'Source site',
    advertisedPrice: 'Advertised market price',
    pricePerM2: 'Price per m²',
    etnTitle: 'ETN zone analysis',
    computedNote: 'Computed from comparable listings',
    etnAvg: 'Comparable listings average:',
    marketDev: 'Deviation from average:',
    overpriced: 'above average',
    underpriced: 'below average',
    etnRef: 'Reference value (ETN):',
    gursTax: 'Estimated GURS tax base:',
    noEtnData: 'Not enough area or price data to compute the ETN micro-location.',
    openListing: 'Open original listing on',
    region: 'Region',
    unknownAddress: 'Unknown address',
    unknownLocation: 'Unknown location',
    property: 'Property',
    sale: 'For sale',
    byAgreement: 'By agreement',
  },
};

const fieldLabel = 'mb-1.5 block text-[12px] font-medium text-ink2';
const selectClass =
  'h-10 w-full cursor-pointer appearance-none rounded-lg border border-line bg-paper px-3 pr-9 text-sm text-ink outline-none transition-colors focus:border-accent-bright';

// ── PRICE SLIDER ─────────────────────────────────────────────────────────────
function PriceRangeSlider({
  minValue, maxValue, maxLimit, onChange, lang
}: {
  minValue: number | null;
  maxValue: number | null;
  maxLimit: number;
  onChange: (min: number | null, max: number | null) => void;
  lang: 'sl' | 'en';
}) {
  const st = searchTranslations[lang];

  const STEP = maxLimit > 500000 ? 10000 : 1000;
  const min = minValue ?? 0;
  const max = maxValue ?? maxLimit;

  const minDisplay = minValue === null ? '0 €' : `${minValue.toLocaleString('sl-SI')} €`;
  const maxDisplay = maxValue === null || maxValue >= maxLimit ? st.noLimit : `${maxValue.toLocaleString('sl-SI')} €`;

  const left = (min / maxLimit) * 100;
  const right = 100 - (max / maxLimit) * 100;

  const updateMin = (raw: number) => {
    const nextMin = Math.min(raw, max - STEP);
    onChange(nextMin <= 0 ? null : nextMin, maxValue);
  };

  const updateMax = (raw: number) => {
    const nextMax = Math.max(raw, min + STEP);
    onChange(minValue, nextMax >= maxLimit ? null : nextMax);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className={fieldLabel + ' mb-0'}>{st.price}</span>
        <span className="text-[12px] font-medium tabular-nums text-ink">
          {minDisplay} – {maxDisplay}
        </span>
      </div>
      <div className="relative h-6">
        <div className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-raised" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent-bright"
          style={{ left: `${left}%`, right: `${right}%` }}
        />
        <input
          type="range"
          aria-label={`${st.price} – min`}
          min={0}
          max={maxLimit}
          step={STEP}
          value={min}
          onChange={(e) => updateMin(Number(e.target.value))}
          className="pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto"
        />
        <input
          type="range"
          aria-label={`${st.price} – max`}
          min={0}
          max={maxLimit}
          step={STEP}
          value={max}
          onChange={(e) => updateMax(Number(e.target.value))}
          className="pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto"
        />
      </div>
      <div className="flex justify-between text-[11px] tabular-nums text-ink3">
        <span>0 €</span>
        <span>{Math.round(maxLimit / 2).toLocaleString('sl-SI')} €</span>
        <span>{st.noLimit}</span>
      </div>
    </div>
  );
}

const PAGE_SIZE = 30;

// ── MAIN CONTENT COMPONENT ─────────────────────────────────────────────────
function SearchContent() {
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const st = searchTranslations[language];

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  const initialMaxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : null;
  const initialMinPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : null;

  const [filters, setFilters] = useState({
    action: searchParams.get('action') || 'vse',
    type: searchParams.get('type') || 'vse',
    location: searchParams.get('location') || '',
    minPrice: initialMinPrice,
    maxPrice: initialMaxPrice,
    sortBy: 'weight_desc',
    rooms: searchParams.get('rooms') || '',
    onlyNewbuilds: searchParams.get('filter') === 'novogradnje',
  });

  useEffect(() => {
    async function fetchListings() {
      setLoading(true);
      try {
        // The API (and PostgREST) cap one response at 1000 rows, so walk the
        // table in pages until the dataset is exhausted.
        const pageSize = 1000;
        const maxRows = 10000;
        const collected: Listing[] = [];
        for (let offset = 0; ; offset += pageSize) {
          const response = await fetch(
            `/api/properties?limit=${pageSize}&offset=${offset}&orderBy=weight_desc`
          );
          if (!response.ok) throw new Error('Napaka pri pridobivanju oglasov');
          const page = (await response.json()) as Listing[];
          if (!Array.isArray(page) || page.length === 0) break;
          collected.push(...page);
          if (page.length < pageSize || collected.length >= maxRows) break;
        }
        setListings(collected);
      } catch (err) {
        setLoadError(true);
        console.error('Napaka pri pridobivanju oglasov:', err);
      }
      setLoading(false);
    }
    fetchListings();
  }, []);

  // Izračun najvišje cene iz baze podatkov za slider limit
  const maxPriceInDb = useMemo(() => {
    const validListings = listings.filter(isValidListing);
    if (validListings.length === 0) return 1500000;

    const maxPrice = Math.max(...validListings.map(l => getComparablePrice(l) || 0));
    return Math.ceil(maxPrice / 50000) * 50000 || 1500000;
  }, [listings]);

  const groupedLocations = useMemo(() => {
    const krajSet = new Map<string, Set<string>>();
    for (const l of listings) {
      if (!l.location || l.location.toLowerCase() === 'n/a') continue;
      const kraj = extractKraj(l.location);
      const region = getRegion(l.location);
      if (!krajSet.has(region)) krajSet.set(region, new Set());
      krajSet.get(region)!.add(kraj);
    }
    return Array.from(krajSet.entries())
      .sort((a, b) => a[0].localeCompare(b[0], 'sl'))
      .map(([region, kraji]) => ({ region, values: Array.from(kraji).sort((a, b) => a.localeCompare(b, 'sl')) }));
  }, [listings]);

  const filteredListings = useMemo(() => {
    let temp = listings.filter(isValidListing);
    if (filters.action !== 'vse') temp = temp.filter((l) => l.status?.toLowerCase().includes(filters.action.toLowerCase()));
    if (filters.type !== 'vse') temp = temp.filter((l) => mapTypeGroup(l.type) === filters.type);
    if (filters.location.trim() !== '') {
      temp = temp.filter((l) => (l.location?.toLowerCase().includes(filters.location.toLowerCase()) || extractKraj(l.location || '').toLowerCase().includes(filters.location.toLowerCase())));
    }
    if (filters.minPrice !== null) temp = temp.filter((l) => { const comparablePrice = getComparablePrice(l); return comparablePrice !== null && comparablePrice >= filters.minPrice!; });
    if (filters.maxPrice !== null) temp = temp.filter((l) => { const comparablePrice = getComparablePrice(l); return comparablePrice !== null && comparablePrice <= filters.maxPrice!; });
    if (filters.rooms !== '') {
      const wanted = Number(filters.rooms);
      temp = temp.filter((l) => (wanted >= 5 ? roomsForListing(l) >= 5 : roomsForListing(l) === wanted));
    }
    if (filters.onlyNewbuilds) temp = temp.filter((l) => l.novogradnja === true || (l.features || []).some((f) => f.toLowerCase().includes('novo')));

    temp.sort((a, b) => {
      if (filters.sortBy === 'weight_desc') {
        const wDiff = (b.weight ?? 50) - (a.weight ?? 50);
        if (wDiff !== 0) return wDiff;
        return new Date(b.posodobljeno_ob || 0).getTime() - new Date(a.posodobljeno_ob || 0).getTime();
      }
      if (filters.sortBy === 'newest') return new Date(b.posodobljeno_ob || 0).getTime() - new Date(a.posodobljeno_ob || 0).getTime();
      if (filters.sortBy === 'price_asc') return (getComparablePrice(a) ?? Infinity) - (getComparablePrice(b) ?? Infinity);
      if (filters.sortBy === 'price_desc') return (getComparablePrice(b) ?? -Infinity) - (getComparablePrice(a) ?? -Infinity);
      if (filters.sortBy === 'area_desc') return (b.area ?? -Infinity) - (a.area ?? -Infinity);
      return 0;
    });
    return temp;
  }, [listings, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / PAGE_SIZE));
  const paginated = filteredListings.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleFilterChange = (name: string, value: string | number | null) => { setCurrentPage(1); setFilters((prev) => ({ ...prev, [name]: value })); };

  // ── DETALJNI ETN IZRAČUN ──────────────────────
  const etnData = useMemo(() => {
    if (!selectedListing || !selectedListing.price || !selectedListing.area || selectedListing.area <= 0) return null;

    const currentM2 = getPriceUnit(selectedListing) === 'per_m2'
      ? Number(selectedListing.price)
      : Math.round(Number(selectedListing.price) / Number(selectedListing.area));

    const selectedGroup = mapTypeGroup(selectedListing.type);
    const selectedArea = Number(selectedListing.area);
    const comparablePrices: number[] = [];

    for (const l of listings) {
      if (!l.price || l.price <= 0 || !l.area || l.area <= 0) continue;
      if (l.id === selectedListing.id) continue;
      if (mapTypeGroup(l.type) !== selectedGroup) continue;

      const area = Number(l.area);
      if (area < selectedArea * 0.6 || area > selectedArea * 1.4) continue;

      const priceM2 = getPriceUnit(l) === 'per_m2'
        ? Number(l.price)
        : Math.round(Number(l.price) / area);
      if (priceM2 > 0) comparablePrices.push(priceM2);
    }

    if (comparablePrices.length < 5) return null;

    const etnZoneAverage = Math.round(comparablePrices.reduce((a, b) => a + b, 0) / comparablePrices.length);
    const deviation = etnZoneAverage > 0 ? (((currentM2 - etnZoneAverage) / etnZoneAverage) * 100).toFixed(1) : '0.0';

    const totalArea = Number(selectedListing.area);
    const etnEstimatedTotal = etnZoneAverage * totalArea;
    const gursTaxBaseEstimate = Math.round(etnEstimatedTotal * 0.81);

    return {
      etnZoneAverage,
      deviation,
      etnEstimatedTotal,
      gursTaxBaseEstimate
    };
  }, [selectedListing, listings]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-paper px-6">
        <p className="text-sm text-ink2">{st.loading}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-paper text-ink">

      {/* Filter vrstica */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-6 py-5 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-12">

            <div className="flex flex-col lg:col-span-3">
              <span className={fieldLabel}>{st.actionLabel}</span>
              <div className="grid h-10 grid-cols-3 gap-1 rounded-lg border border-line bg-raised p-1">
                {([['vse', st.all], ['prodaja', st.forSale], ['oddaja', st.forRent]] as [string, string][]).map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => handleFilterChange('action', value)}
                    className={`cursor-pointer rounded-md px-2 text-[13px] font-medium transition-colors ${
                      filters.action === value
                        ? 'border border-line-strong bg-surface text-ink'
                        : 'border border-transparent text-ink2 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col lg:col-span-2">
              <label htmlFor="f-type" className={fieldLabel}>{st.typeLabel}</label>
              <div className="relative">
                <select
                  id="f-type"
                  value={filters.type}
                  onChange={(e) => handleFilterChange('type', e.target.value)}
                  className={selectClass}
                >
                  <option value="vse">{st.allTypes}</option>
                  <option value="stanovanje">{st.apartment}</option>
                  <option value="hisa">{st.house}</option>
                  <option value="poslovni">{st.commercial}</option>
                  <option value="zemljisce">{st.land}</option>
                  <option value="vikend">{st.weekend}</option>
                </select>
                <FontAwesomeIcon icon={faChevronDown} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink3" />
              </div>
            </div>

            <div className="flex flex-col lg:col-span-3">
              <label htmlFor="f-location" className={fieldLabel}>{st.locationLabel}</label>
              <div className="relative">
                <select
                  id="f-location"
                  value={filters.location}
                  onChange={(e) => { handleFilterChange('location', e.target.value); }}
                  className={selectClass}
                >
                  <option value="">{st.allLocations}</option>
                  {groupedLocations.map(({ region, values }) => (
                    <optgroup key={region} label={region}>
                      {values.map((kraj) => (<option key={kraj} value={kraj}>{kraj}</option>))}
                    </optgroup>
                  ))}
                </select>
                <FontAwesomeIcon icon={faChevronDown} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink3" />
              </div>
            </div>

            <div className="flex flex-col lg:col-span-2">
              <label htmlFor="f-rooms" className={fieldLabel}>{st.roomsLabel}</label>
              <div className="relative">
                <select
                  id="f-rooms"
                  value={filters.rooms}
                  onChange={(e) => handleFilterChange('rooms', e.target.value)}
                  className={selectClass}
                >
                  <option value="">{st.anyRooms}</option>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <option key={num} value={String(num)}>{num === 5 ? '5+' : num}</option>
                  ))}
                </select>
                <FontAwesomeIcon icon={faChevronDown} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink3" />
              </div>
            </div>

            <div className="flex flex-col lg:col-span-2">
              <label htmlFor="f-sort" className={fieldLabel}>{st.sortLabel}</label>
              <div className="relative">
                <select
                  id="f-sort"
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className={selectClass}
                >
                  <option value="weight_desc">{st.recommended}</option>
                  <option value="newest">{st.newest}</option>
                  <option value="price_asc">{st.priceAsc}</option>
                  <option value="price_desc">{st.priceDesc}</option>
                  <option value="area_desc">{st.areaDesc}</option>
                </select>
                <FontAwesomeIcon icon={faChevronDown} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-ink3" />
              </div>
            </div>
          </div>

          <div className="mt-5 max-w-lg">
            <PriceRangeSlider
              minValue={filters.minPrice}
              maxValue={filters.maxPrice}
              maxLimit={maxPriceInDb}
              onChange={(min, max) => { setCurrentPage(1); setFilters((prev) => ({ ...prev, minPrice: min, maxPrice: max })); }}
              lang={language}
            />
          </div>
        </div>
      </section>

      {/* Glavni seznam/mreža */}
      <main className="mx-auto w-full max-w-[1280px] grow px-6 py-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <p className="text-sm text-ink2">
            {st.found} <span className="font-medium tabular-nums text-ink">{filteredListings.length}</span> {st.listings}
            {totalPages > 1 && (<span className="ml-2 text-[12px] tabular-nums text-ink3">· {st.page} {currentPage}/{totalPages}</span>)}
          </p>
          <button
            onClick={() => setLayoutMode((mode) => (mode === 'grid' ? 'list' : 'grid'))}
            title={layoutMode === 'grid' ? st.listListLabel : st.listGridLabel}
            aria-label={layoutMode === 'grid' ? st.listListLabel : st.listGridLabel}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-[13px] font-medium text-ink2 transition-colors hover:bg-raised hover:text-ink"
          >
            <FontAwesomeIcon icon={layoutMode === 'grid' ? faList : faTableCellsLarge} className="h-3.5 w-3.5" />
            {layoutMode === 'grid' ? st.listList : st.listGrid}
          </button>
        </div>

        <div className="flex flex-col gap-6">
          <div className="min-w-0 w-full">
            {loadError && listings.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-line-strong px-6 py-16 text-center">
                <p className="text-[15px] font-medium text-ink">{st.unavailable}</p>
                <p className="mt-1 text-[13px] text-ink2">{st.unavailableSub}</p>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-line-strong px-6 py-16 text-center">
                <p className="text-[15px] font-medium text-ink">{st.noResults}</p>
                <button
                  onClick={() => setFilters({ action: 'vse', type: 'vse', location: '', minPrice: null, maxPrice: null, sortBy: 'weight_desc', rooms: '', onlyNewbuilds: false })}
                  className="mt-4 cursor-pointer rounded-lg border border-line-strong px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-raised"
                >
                  {st.resetFilters}
                </button>
              </div>
            ) : (
              <>
                <div className={layoutMode === 'grid' ? 'grid gap-5 grid-cols-[repeat(auto-fit,minmax(270px,1fr))]' : 'grid grid-cols-1 gap-4'}>
                  {paginated.map((listing, idx) => {
                    const isRent = listing.status?.toLowerCase().includes('oddaja');
                    return (
                      <article
                        key={listing.id}
                        className="group flex flex-col overflow-hidden rounded-[12px] border border-line bg-surface transition-colors hover:border-line-strong"
                      >
                        <div className="relative h-48 w-full overflow-hidden bg-raised">
                          {listing.image ? (
                            <Image
                              src={listing.image}
                              alt={listing.location}
                              fill
                              sizes="(max-width: 768px) 100vw, 33vw"
                              loading={idx < 6 ? 'eager' : 'lazy'}
                              className="object-cover"
                              unoptimized={true}
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink3">
                              <FontAwesomeIcon icon={faBuilding} className="h-6 w-6" />
                              <span className="text-[12px]">{st.noImage}</span>
                            </div>
                          )}
                          <span className="absolute left-3 top-3 rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink2">
                            {listing.site}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <div className="mb-2 flex items-start justify-between gap-3">
                            <h2 className="line-clamp-2 text-[15px] font-medium leading-snug text-ink" title={listing.location}>
                              <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-1.5 h-3 w-3 text-ink3" />
                              {listing.location || st.unknownLocation}
                            </h2>
                            <span className="whitespace-nowrap text-[18px] font-semibold leading-none tracking-tight tabular-nums text-ink">
                              {formatListingPrice(listing)}
                            </span>
                          </div>

                          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[12px] text-ink2">
                            <span className="flex items-center gap-1.5 tabular-nums">
                              <FontAwesomeIcon icon={faRulerCombined} className="h-3 w-3 text-ink3" />
                              {listing.area && listing.area > 0 ? `${listing.area} m²` : '/'}
                            </span>
                            <span className="flex items-center gap-1.5 tabular-nums">
                              <FontAwesomeIcon icon={faMoneyBill} className="h-3 w-3 text-ink3" />
                              {formatPricePerM2(listing)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <FontAwesomeIcon icon={faTag} className="h-3 w-3 text-ink3" />
                              <span className="capitalize">{listing.type || listing.status || st.sale}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${isRent ? 'bg-moss' : 'bg-accent-bright'}`} />
                              <span className="capitalize">{listing.status || st.sale}</span>
                            </span>
                          </div>

                          <div className="mt-auto">
                            <button
                              onClick={() => setSelectedListing(listing)}
                              className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink transition-colors hover:bg-raised active:scale-[0.995]"
                            >
                              <FontAwesomeIcon icon={faEye} className="h-3.5 w-3.5 text-ink3" />
                              {st.viewListing}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      aria-label={language === 'sl' ? 'Prejšnja stran' : 'Previous page'}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-ink2 transition-colors hover:bg-raised hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                      <FontAwesomeIcon icon={faChevronLeft} className="h-3 w-3" />
                    </button>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      let page: number;
                      if (totalPages <= 7) page = i + 1;
                      else if (currentPage <= 4) page = i + 1;
                      else if (currentPage >= totalPages - 3) page = totalPages - 6 + i;
                      else page = currentPage - 3 + i;
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`h-9 w-9 cursor-pointer rounded-lg border text-[13px] font-medium tabular-nums transition-colors ${
                            currentPage === page
                              ? 'border-line-strong bg-raised text-ink'
                              : 'border-line text-ink2 hover:bg-raised hover:text-ink'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      aria-label={language === 'sl' ? 'Naslednja stran' : 'Next page'}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-ink2 transition-colors hover:bg-raised hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                      <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* POP-UP MODALNO OKNO */}
      {selectedListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedListing(null); }}
        >
          <div className="relative flex max-h-[90vh] w-full max-w-[980px] flex-col overflow-hidden rounded-[16px] border border-line bg-paper">

            <button
              onClick={() => setSelectedListing(null)}
              aria-label={language === 'sl' ? 'Zapri' : 'Close'}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink2 transition-colors hover:bg-raised hover:text-ink"
            >
              <FontAwesomeIcon icon={faTimes} className="h-3.5 w-3.5" />
            </button>

            <div className="grid h-full grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-2">

              <div className="flex flex-col gap-4">
                <div className="relative h-56 w-full overflow-hidden rounded-[10px] border border-line bg-raised sm:h-64">
                  {selectedListing.image ? (
                    <Image src={selectedListing.image} alt={selectedListing.location} fill className="object-cover" unoptimized={true} />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink3">
                      <FontAwesomeIcon icon={faBuilding} className="h-6 w-6" />
                      <span className="text-[12px]">{st.noImage}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-center gap-1.5 rounded-[10px] border border-line bg-surface p-5">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink3">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="h-3 w-3" />
                    {st.approxLocation}
                  </div>
                  <div className="text-[22px] font-medium leading-snug text-ink">
                    {extractKraj(selectedListing.location) || st.unknownLocation}
                  </div>
                  <div className="text-[13px] text-ink2">
                    {st.region}: {getRegion(selectedListing.location)}
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-ink3">{st.locNote}</p>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div>
                  <div className="mb-1 text-[12px] font-medium capitalize text-ink3">
                    {selectedListing.type || st.property} · {selectedListing.status || st.sale}
                  </div>
                  <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink">
                    {selectedListing.location || st.unknownAddress}
                  </h2>

                  <div className="my-4 grid grid-cols-2 gap-3 border-y border-line py-3">
                    <div>
                      <span className="block text-[12px] text-ink3">{st.area}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[15px] font-medium tabular-nums text-ink">
                        <FontAwesomeIcon icon={faRulerCombined} className="h-3.5 w-3.5 text-ink3" />
                        {selectedListing.area && selectedListing.area > 0 ? `${selectedListing.area} m²` : '/'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[12px] text-ink3">{st.sourceSite}</span>
                      <span className="mt-0.5 block text-[15px] font-medium capitalize text-ink">
                        {selectedListing.site}
                      </span>
                    </div>
                  </div>

                  <div className="mb-1 flex items-end justify-between gap-3">
                    <div>
                      <span className="block text-[12px] text-ink3">{st.advertisedPrice}</span>
                      <div className="text-[28px] font-semibold leading-tight tracking-tight tabular-nums text-ink">
                        {formatListingPrice(selectedListing, st.byAgreement)}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-[12px] text-ink3">{st.pricePerM2}</span>
                      <div className="text-[14px] font-medium tabular-nums text-ink2">
                        {formatPricePerM2(selectedListing)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 rounded-[10px] border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                      <FontAwesomeIcon icon={faCalculator} className="h-3.5 w-3.5 text-ink3" />
                      {st.etnTitle}
                    </div>
                    <span className="text-[11px] text-ink3">{st.computedNote}</span>
                  </div>

                  {etnData ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="mb-0.5 block text-[12px] text-ink3">{st.etnAvg}</span>
                          <span className="text-[15px] font-medium tabular-nums text-ink">
                            {etnData.etnZoneAverage.toLocaleString('sl-SI')} €/m²
                          </span>
                        </div>
                        <div>
                          <span className="mb-0.5 block text-[12px] text-ink3">{st.marketDev}</span>
                          <span className={`text-[15px] font-medium tabular-nums ${Number(etnData.deviation) >= 0 ? 'text-accent' : 'text-moss'}`}>
                            {Number(etnData.deviation) >= 0 ? '+' : ''}{etnData.deviation}% ({Number(etnData.deviation) >= 0 ? st.overpriced : st.underpriced})
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 border-t border-line pt-3">
                        <div>
                          <span className="mb-0.5 block text-[12px] text-ink3">{st.etnRef}</span>
                          <span className="text-[14px] font-medium tabular-nums text-ink">
                            {etnData.etnEstimatedTotal.toLocaleString('sl-SI')} €
                          </span>
                        </div>
                        <div>
                          <span className="mb-0.5 block text-[12px] text-ink3">{st.gursTax}</span>
                          <span className="text-[14px] font-medium tabular-nums text-ink">
                            {etnData.gursTaxBaseEstimate.toLocaleString('sl-SI')} €
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[12px] leading-relaxed text-ink3">
                      {st.noEtnData}
                    </p>
                  )}
                </div>

                <div>
                  <a
                    href={selectedListing.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent-solid px-4 text-sm font-medium text-accent-ink transition-opacity hover:opacity-90 active:scale-[0.995]"
                  >
                    {st.openListing} {selectedListing.site}
                    <FontAwesomeIcon icon={faExternalLinkAlt} className="h-3 w-3" />
                  </a>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-paper px-6"><div className="h-3 w-3 border border-line-strong" /></div>}>
      <SearchContent />
    </Suspense>
  );
}
