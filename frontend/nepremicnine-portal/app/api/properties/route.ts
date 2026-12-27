import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  PAGE_SIZE,
  filterListings,
  getPriceUnit,
  getTotalPrice,
  isValidListing,
  mapTypeGroup,
  maxComparablePrice,
  paginate,
  sortListings,
  statsGroup,
  type RawListing,
  type SearchParams,
} from "@/lib/oglasi";
import { getActiveRows, getLastUpdated } from "@/lib/oglasi-data";

type HomeProperty = {
  id: string;
  title: string;
  location: string;
  city: "Ljubljana" | "Maribor" | "Koper" | "Kranj" | "Celje";
  price: number;
  priceUnit: "total" | "per_m2";
  totalPrice: number;
  area: number;
  rooms: number;
  year: number;
  image: string;
  badgeType: "emerald" | "slate" | "amber" | "indigo";
  badgeText: string;
  isPremium: boolean;
  filterTag: "novogradnje" | "24h" | "premium" | "rabljeno";
  type: "stanovanje" | "hisa" | "poslovni" | "vikend";
  weight: number;
  link: string | null;
  site: string | null;
};

const SUPPORTED_CITIES: HomeProperty["city"][] = [
  "Ljubljana",
  "Maribor",
  "Koper",
  "Kranj",
  "Celje",
];

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1560185007-5f0bb1866cab?auto=format&fit=crop&w=1200&q=80";

function pickCity(location: string | null): HomeProperty["city"] {
  const normalized = (location || "").toLowerCase();
  const match = SUPPORTED_CITIES.find((city) =>
    normalized.includes(city.toLowerCase())
  );
  return match ?? "Ljubljana";
}

function mapType(rawType: string | null): HomeProperty["type"] {
  const t = (rawType || "").toLowerCase();
  if (t.includes("hi") || t.includes("house")) return "hisa";
  if (t.includes("vikend")) return "vikend";
  if (t.includes("poslov")) return "poslovni";
  return "stanovanje";
}

function roomsFromArea(area: number): number {
  if (area >= 120) return 5;
  if (area >= 90) return 4;
  if (area >= 60) return 3;
  if (area >= 35) return 2;
  return 1;
}

function parseRoomsFromText(text: string | null | undefined): number | null {
  if (!text) return null;
  const t = text.toLowerCase();
  if (t.includes("garsonjera") || t.includes("studio")) return 1;
  const match = t.match(/(\d+)[- ]?sob/);
  if (match) return Math.min(parseInt(match[1], 10), 5);
  return null;
}

function parseYearFromFeatures(features: string[] | null | undefined): number | null {
  if (!features) return null;
  for (const feat of features) {
    const match = feat.match(/\b(19[5-9]\d|20[0-2]\d|203[0])\b/);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

function buildTitle(row: RawListing): string {
  if (row.type && row.type.trim().length > 3 && !["prodaja", "oddaja", "najem"].includes(row.type.trim().toLowerCase())) {
    return row.type.trim();
  }
  const type = mapType(row.type);
  const typeLabel =
    type === "hisa" ? "Hiša" :
    type === "poslovni" ? "Poslovni prostor" :
    type === "vikend" ? "Vikend" :
    "Stanovanje";
  return `${typeLabel} – ${row.location || "Slovenija"}`;
}

function mapHomeProperty(row: RawListing): HomeProperty {
  const weight = row.weight ?? 50;
  const status = (row.status || "prodaja").toLowerCase();
  const city = pickCity(row.location);
  const area = row.area ?? 0;
  const isPremium = weight >= 80;
  const badgeType: HomeProperty["badgeType"] =
    status === "oddaja" ? "indigo" : isPremium ? "amber" : "slate";
  const badgeText =
    status === "oddaja"
      ? "Oddaja"
      : isPremium
      ? "Premium"
      : status === "prodaja"
      ? "Prodaja"
      : "Oglas";
  const isNovogradnja = row.novogradnja === true;
  const filterTag: HomeProperty["filterTag"] =
    isNovogradnja ? "novogradnje" : isPremium ? "premium" : "rabljeno";

  const parsedRooms =
    parseRoomsFromText(row.type) ??
    parseRoomsFromText(row.title) ??
    roomsFromArea(area);

  const parsedYear =
    row.leto_izgradnje ??
    parseYearFromFeatures(row.features) ??
    (2000 + (Number(String(row.id).slice(-2)) % 25));

  return {
    id: String(row.id),
    title: buildTitle(row),
    location: row.location || city,
    city,
    price: row.price ?? 0,
    priceUnit: getPriceUnit(row),
    totalPrice: getTotalPrice(row),
    area,
    rooms: parsedRooms,
    year: parsedYear,
    image: row.image || PLACEHOLDER_IMAGE,
    badgeType,
    badgeText,
    isPremium,
    filterTag,
    type: mapType(row.type),
    weight,
    link: row.link,
    site: row.site,
  };
}

function emptyStats() {
  return {
    activeAdsCount: 0,
    newbuildCount: 0,
    uniqueLocationsCount: 0,
    typeCounts: { poslovni: 0, zemljisca: 0, hise: 0, stanovanja: 0 },
    actionCounts: {
      poslovni: { prodaja: 0, oddaja: 0 },
      zemljisca: { prodaja: 0, oddaja: 0 },
      hise: { prodaja: 0, oddaja: 0 },
      stanovanja: { prodaja: 0, oddaja: 0 },
    },
    lastUpdated: null as string | null,
  };
}

function makeEtn(rows: RawListing[], id: string) {
  const selected = rows.find((row) => String(row.id) === id);
  if (
    !selected ||
    !selected.price ||
    selected.price <= 0 ||
    !selected.area ||
    selected.area <= 0
  ) {
    return null;
  }

  const currentM2 =
    getPriceUnit(selected) === "per_m2"
      ? Number(selected.price)
      : Math.round(Number(selected.price) / Number(selected.area));
  const selectedGroup = mapTypeGroup(selected.type);
  const selectedArea = Number(selected.area);
  const comparablePrices: number[] = [];

  for (const row of rows) {
    if (!row.price || row.price <= 0 || !row.area || row.area <= 0) continue;
    if (String(row.id) === id) continue;
    if (mapTypeGroup(row.type) !== selectedGroup) continue;
    const area = Number(row.area);
    if (area < selectedArea * 0.6 || area > selectedArea * 1.4) continue;
    const priceM2 =
      getPriceUnit(row) === "per_m2"
        ? Number(row.price)
        : Math.round(Number(row.price) / area);
    if (priceM2 > 0) comparablePrices.push(priceM2);
  }

  if (comparablePrices.length < 5) return null;

  const etnZoneAverage = Math.round(
    comparablePrices.reduce((a, b) => a + b, 0) / comparablePrices.length
  );
  const deviation =
    etnZoneAverage > 0
      ? (((currentM2 - etnZoneAverage) / etnZoneAverage) * 100).toFixed(1)
      : "0.0";
  const etnEstimatedTotal = etnZoneAverage * selectedArea;
  return {
    etnZoneAverage,
    deviation,
    etnEstimatedTotal,
    gursTaxBaseEstimate: Math.round(etnEstimatedTotal * 0.81),
    comparableCount: comparablePrices.length,
  };
}

function parseFilters(searchParams: URLSearchParams): SearchParams {
  const num = (name: string) => {
    const raw = searchParams.get(name);
    if (raw === null || raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  };
  return {
    action: searchParams.get("action") || "vse",
    type: searchParams.get("type") || "vse",
    location: searchParams.get("location") || "",
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    rooms: searchParams.get("rooms") || "",
    novogradnja: searchParams.get("filter") === "novogradnje",
    sortBy: searchParams.get("sortBy") || searchParams.get("orderBy") || "",
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = Number(searchParams.get("limit") || "50");
    const offsetParam = Number(searchParams.get("offset") || "0");
    const orderBy = searchParams.get("orderBy") || "";
    const view = searchParams.get("view") || "raw";

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      if (view === "stats") return NextResponse.json(emptyStats());
      if (view === "search") {
        return NextResponse.json({
          items: [],
          total: 0,
          page: 1,
          pageSize: PAGE_SIZE,
          totalPages: 1,
          locations: [],
          maxPrice: 0,
        });
      }
      if (view === "etn") return NextResponse.json({ etn: null });
      return NextResponse.json([]);
    }

    const supabase = createClient(url, key);

    if (view === "etn") {
      const rows = await getActiveRows(supabase);
      return NextResponse.json({ etn: makeEtn(rows, searchParams.get("id") || "") });
    }

    if (view === "stats") {
      const rows = await getActiveRows(supabase);

      const typeCounts = { poslovni: 0, zemljisca: 0, hise: 0, stanovanja: 0 };
      const actionCounts = {
        poslovni: { prodaja: 0, oddaja: 0 },
        zemljisca: { prodaja: 0, oddaja: 0 },
        hise: { prodaja: 0, oddaja: 0 },
        stanovanja: { prodaja: 0, oddaja: 0 },
      };
      const locations = new Set<string>();
      let newbuildCount = 0;
      for (const row of rows) {
        const group = statsGroup(row.type);
        typeCounts[group] += 1;
        const status = (row.status || "").toLowerCase();
        if (status.includes("oddaja")) actionCounts[group].oddaja += 1;
        else actionCounts[group].prodaja += 1;
        const loc = row.location?.trim().toLowerCase();
        if (loc && loc !== "n/a") locations.add(loc);
        if (row.novogradnja === true) newbuildCount += 1;
      }

      const lastUpdated = await getLastUpdated(supabase).catch(() => null);

      return NextResponse.json({
        activeAdsCount: rows.length,
        newbuildCount,
        uniqueLocationsCount: locations.size,
        typeCounts,
        actionCounts,
        lastUpdated: lastUpdated ?? null,
      });
    }

    if (view === "search") {
      const rows = await getActiveRows(supabase);
      const filters = parseFilters(searchParams);
      const filtered = filterListings(rows, filters);
      const sorted = sortListings(filtered, filters.sortBy);
      const requestedSize = Number(
        searchParams.get("pageSize") || searchParams.get("limit") || PAGE_SIZE
      );
      const pageSize = Number.isFinite(requestedSize)
        ? Math.min(Math.max(Math.floor(requestedSize), 1), 100)
        : PAGE_SIZE;
      const page = Number(searchParams.get("page") || "1");
      const result = paginate(sorted, page, pageSize);

      // Location options and the slider limit only change with the dataset,
      // so they travel with the first page and are kept by the client.
      const extras: { locations?: string[]; maxPrice?: number } = {};
      if (result.page === 1) {
        const locationSet = new Set<string>();
        for (const row of rows) {
          if (!row.location) continue;
          if (row.location.toLowerCase() === "n/a") continue;
          locationSet.add(row.location);
        }
        extras.locations = Array.from(locationSet).sort((a, b) =>
          a.localeCompare(b, "sl")
        );
        extras.maxPrice = maxComparablePrice(rows);
      }

      return NextResponse.json({
        ...result,
        ...extras,
      });
    }

    if (view === "home") {
      const rows = await getActiveRows(supabase);
      const sorted = sortListings(rows, orderBy === "weight_desc" ? "weight_desc" : "newest");
      const limit = Number.isFinite(limitParam)
        ? Math.min(Math.max(Math.floor(limitParam), 1), 100)
        : 50;
      return NextResponse.json(sorted.slice(0, limit).map(mapHomeProperty));
    }

    // Raw list view. Filters and sorting run server-side over the cached valid rows.
    const rows = await getActiveRows(supabase);
    const filters = parseFilters(searchParams);
    const filtered = filterListings(rows, filters);
    const sortKey = filters.sortBy || (orderBy === "weight_desc" ? "weight_desc" : "newest");
    const sorted = sortListings(filtered, sortKey);
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(Math.floor(limitParam), 1), 1000)
      : 50;
    const offset = Number.isFinite(offsetParam) ? Math.max(Math.floor(offsetParam), 0) : 0;
    const page = sorted.slice(offset, offset + limit);
    if (!page.every(isValidListing)) {
      return NextResponse.json({ error: "Invalid listing in response" }, { status: 500 });
    }
    return NextResponse.json(page);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
