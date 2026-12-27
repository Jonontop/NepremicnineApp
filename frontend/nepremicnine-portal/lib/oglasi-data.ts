// Server-side data access for listings. One cached full fetch of the valid,
// non-expired rows is shared by the search, stats, home and ETN views, so
// every view counts the same rows and does not rescan the table per request.

import type { SupabaseClient } from "@supabase/supabase-js";
import { isValidListing, type RawListing } from "./oglasi";

const ROW_PAGE_SIZE = 1000;
const CACHE_TTL_MS = 120_000;

type CacheEntry = {
  rows: RawListing[];
  fetchedAt: number;
};

let cache: CacheEntry | null = null;
let inflight: Promise<RawListing[]> | null = null;

export function clearListingsCache() {
  cache = null;
  inflight = null;
}

async function fetchAllValidRows(supabase: SupabaseClient): Promise<RawListing[]> {
  const base = () =>
    supabase
      .from("nepremicnine_oglasi")
      .select("*", { count: "exact" })
      .gt("price", 0)
      .neq("status", "potečeno")
      .not("location", "is", null)
      .neq("location", "")
      .neq("location", "N/A");

  const { count, error } = await base().range(0, 0);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  if (total === 0) return [];

  type RowPage = { data: RawListing[] | null; error: { message: string } | null };
  const pages: PromiseLike<RowPage>[] = [];
  for (let from = 0; from < total; from += ROW_PAGE_SIZE) {
    pages.push(
      base()
        .order("id", { ascending: true })
        .range(from, Math.min(from + ROW_PAGE_SIZE - 1, total - 1))
    );
  }

  const results = await Promise.all(pages);
  const rows: RawListing[] = [];
  for (const result of results) {
    if (result.error) throw new Error(result.error.message);
    if (result.data) rows.push(...result.data);
  }
  return rows.filter(isValidListing);
}

export async function getActiveRows(supabase: SupabaseClient): Promise<RawListing[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.rows;
  }
  if (!inflight) {
    inflight = fetchAllValidRows(supabase)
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

export async function getLastUpdated(
  supabase: SupabaseClient
): Promise<string | null> {
  const { data } = await supabase
    .from("nepremicnine_oglasi")
    .select("posodobljeno_ob")
    .order("posodobljeno_ob", { ascending: false, nullsFirst: false })
    .limit(1);
  return data?.[0]?.posodobljeno_ob ?? null;
}
