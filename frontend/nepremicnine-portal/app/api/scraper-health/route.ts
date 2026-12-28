import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type SiteStats = {
  site: string;
  total: number;
  prodaja: number;
  oddaja: number;
  priceZero: number;
  noImage: number;
  noLocation: number;
  lastUpdated: string | null;
  avgPrice: number;
};

type HealthRow = {
  site: string | null;
  status: string | null;
  price: number | null;
  image: string | null;
  location: string | null;
  posodobljeno_ob: string | null;
};

const ROW_PAGE_SIZE = 1000;
const CACHE_TTL_MS = 60_000;

type CacheEntry = {
  rows: HealthRow[];
  fetchedAt: number;
};

let cache: CacheEntry | null = null;
let inflight: Promise<HealthRow[]> | null = null;

export function clearHealthCache() {
  cache = null;
  inflight = null;
}

async function fetchRows(supabase: SupabaseClient): Promise<HealthRow[]> {
  const base = () =>
    supabase
      .from("nepremicnine_oglasi")
      .select("site,status,price,image,location,posodobljeno_ob", {
        count: "exact",
      });

  const { count, error } = await base().range(0, 0);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  if (total === 0) return [];

  type RowPage = { data: HealthRow[] | null; error: { message: string } | null };
  const pages: PromiseLike<RowPage>[] = [];
  for (let from = 0; from < total; from += ROW_PAGE_SIZE) {
    pages.push(
      base()
        .order("id", { ascending: true })
        .range(from, Math.min(from + ROW_PAGE_SIZE - 1, total - 1))
    );
  }

  const results = await Promise.all(pages);
  const rows: HealthRow[] = [];
  for (const result of results) {
    if (result.error) throw new Error(result.error.message);
    if (result.data) rows.push(...result.data);
  }
  return rows;
}

async function getRows(supabase: SupabaseClient): Promise<HealthRow[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.rows;
  }
  if (!inflight) {
    inflight = fetchRows(supabase)
      .then((rows) => {
        cache = { rows, fetchedAt: Date.now() };
        return rows;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

function buildStats(rows: HealthRow[]) {
  const siteMap = new Map<string, SiteStats & { priceSum: number; priceCount: number }>();

  let activeListings = 0;
  let expiredListings = 0;
  let lastFullRun: string | null = null;

  for (const row of rows) {
    const siteName = row.site || "unknown";
    let entry = siteMap.get(siteName);
    if (!entry) {
      entry = {
        site: siteName,
        total: 0,
        prodaja: 0,
        oddaja: 0,
        priceZero: 0,
        noImage: 0,
        noLocation: 0,
        lastUpdated: null,
        avgPrice: 0,
        priceSum: 0,
        priceCount: 0,
      };
      siteMap.set(siteName, entry);
    }

    const status = (row.status || "").toLowerCase();
    entry.total += 1;
    if (status === "prodaja") entry.prodaja += 1;
    if (status === "oddaja") entry.oddaja += 1;
    if (status !== "potečeno") activeListings += 1;
    else expiredListings += 1;

    if (!row.price || row.price <= 0) {
      entry.priceZero += 1;
    } else {
      entry.priceSum += Number(row.price);
      entry.priceCount += 1;
    }

    const image = (row.image || "").trim();
    if (image === "") entry.noImage += 1;

    const location = (row.location || "").trim();
    if (location === "" || location.toLowerCase() === "n/a") {
      entry.noLocation += 1;
    }

    if (row.posodobljeno_ob) {
      if (!entry.lastUpdated || row.posodobljeno_ob > entry.lastUpdated) {
        entry.lastUpdated = row.posodobljeno_ob;
      }
      if (!lastFullRun || row.posodobljeno_ob > lastFullRun) {
        lastFullRun = row.posodobljeno_ob;
      }
    }
  }

  const sites: SiteStats[] = Array.from(siteMap.values()).map((entry) => ({
    site: entry.site,
    total: entry.total,
    prodaja: entry.prodaja,
    oddaja: entry.oddaja,
    priceZero: entry.priceZero,
    noImage: entry.noImage,
    noLocation: entry.noLocation,
    lastUpdated: entry.lastUpdated,
    avgPrice:
      entry.priceCount > 0 ? Math.round(entry.priceSum / entry.priceCount) : 0,
  }));
  sites.sort((a, b) => b.total - a.total);

  const total = rows.length;
  const totalPriceZero = sites.reduce((sum, s) => sum + s.priceZero, 0);
  const totalNoImage = sites.reduce((sum, s) => sum + s.noImage, 0);
  const totalNoLocation = sites.reduce((sum, s) => sum + s.noLocation, 0);

  return {
    totalListings: total,
    activeListings,
    expiredListings,
    sites,
    lastFullRun,
    dataQuality: {
      withPrice: total - totalPriceZero,
      withImage: total - totalNoImage,
      withLocation: total - totalNoLocation,
      total,
    },
  };
}

export async function GET() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      return NextResponse.json(
        { error: "Supabase credentials not configured" },
        { status: 500 }
      );
    }

    const supabase = createClient(url, key);
    const rows = await getRows(supabase);
    return NextResponse.json(buildStats(rows));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
