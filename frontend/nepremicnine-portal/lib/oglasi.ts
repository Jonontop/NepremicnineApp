// Shared listing rules used by the API routes and the search page.
// Keeping them in one place makes the server-side filters and the
// displayed values agree (price unit, type group, rooms, validity).

export type RawListing = {
  id: string | number;
  location: string | null;
  price: number | null;
  area: number | null;
  status: string | null;
  type: string | null;
  site: string | null;
  link: string | null;
  image: string | null;
  features: string[] | null;
  posodobljeno_ob: string | null;
  weight: number | null;
  novogradnja?: boolean | null;
  leto_izgradnje?: number | null;
  price_unit?: string | null;
  title?: string | null;
};

export type SearchParams = {
  action?: string;
  type?: string;
  location?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  rooms?: string;
  novogradnja?: boolean;
  sortBy?: string;
};

export type PriceUnit = "total" | "per_m2";

export const PAGE_SIZE = 30;

export function isValidListing(row: Pick<RawListing, "price" | "location">): boolean {
  if (!row.price || row.price <= 0) return false;
  const location = (row.location || "").trim();
  if (location === "" || location.toLowerCase() === "n/a") return false;
  return true;
}

export function getPriceUnit(
  row: Pick<RawListing, "price_unit" | "features">
): PriceUnit {
  const unit = (row.price_unit || "").toLowerCase();
  if (unit.includes("m2") || unit.includes("m²") || unit.includes("sqm")) return "per_m2";
  const featureText = (row.features || []).join(" ").toLowerCase();
  if (
    featureText.includes("€/m") ||
    featureText.includes("eur/m") ||
    featureText.includes("cena na m")
  ) {
    return "per_m2";
  }
  return "total";
}

export function getTotalPrice(
  row: Pick<RawListing, "price" | "area" | "price_unit" | "features">
): number {
  const price = row.price ?? 0;
  if (getPriceUnit(row) === "per_m2" && row.area && row.area > 0) {
    return Math.round(price * row.area);
  }
  return price;
}

export function getComparablePrice(
  row: Pick<RawListing, "price" | "area" | "price_unit" | "features">
): number | null {
  if (!row.price || row.price <= 0) return null;
  if (getPriceUnit(row) === "per_m2" && row.area && row.area > 0) {
    return Math.round(Number(row.price) * Number(row.area));
  }
  return Number(row.price);
}

export type TypeGroup = "stanovanje" | "hisa" | "vikend" | "poslovni" | "zemljisce";

export function mapTypeGroup(rawType: string | null | undefined): TypeGroup {
  const t = (rawType || "").toLowerCase();
  if (t.includes("vikend")) return "vikend";
  if (t.includes("hiš") || t.includes("hi") || t.includes("house")) return "hisa";
  if (t.includes("poslov") || t.includes("office")) return "poslovni";
  if (t.includes("zem") || t.includes("parcela") || t.includes("land")) return "zemljisce";
  return "stanovanje";
}

export function statsGroup(rawType: string | null | undefined): "stanovanja" | "hise" | "zemljisca" | "poslovni" {
  const group = mapTypeGroup(rawType);
  if (group === "hisa") return "hise";
  if (group === "zemljisce") return "zemljisca";
  if (group === "poslovni") return "poslovni";
  return "stanovanja";
}

export function extractKraj(location: string): string {
  const part = (location || "").split(/[,\-–]/)[0].trim();
  return part.length > 0 ? part : location;
}

function roomsFromArea(area: number | null | undefined): number {
  const a = Number(area) || 0;
  if (a >= 120) return 5;
  if (a >= 90) return 4;
  if (a >= 60) return 3;
  if (a >= 35) return 2;
  return 1;
}

export function roomsForListing(
  row: Pick<RawListing, "type" | "area">
): number {
  const text = (row.type || "").toLowerCase();
  if (text.includes("garsonjera") || text.includes("studio")) return 1;
  const match = text.match(/(\d+)[- ]?sob/);
  if (match) return Math.min(parseInt(match[1], 10), 5);
  return roomsFromArea(row.area);
}

export function filterListings<T extends RawListing>(
  rows: T[],
  filters: SearchParams
): T[] {
  let temp = rows.filter(isValidListing);

  const action = (filters.action || "vse").toLowerCase();
  if (action !== "vse" && action !== "") {
    temp = temp.filter((l) =>
      (l.status || "").toLowerCase().includes(action)
    );
  }

  if (filters.type && filters.type !== "vse") {
    temp = temp.filter((l) => mapTypeGroup(l.type) === filters.type);
  }

  const location = (filters.location || "").trim().toLowerCase();
  if (location !== "") {
    temp = temp.filter(
      (l) =>
        (l.location || "").toLowerCase().includes(location) ||
        extractKraj(l.location || "").toLowerCase().includes(location)
    );
  }

  if (filters.minPrice !== null && filters.minPrice !== undefined) {
    const minPrice = filters.minPrice;
    temp = temp.filter((l) => {
      const comparable = getComparablePrice(l);
      return comparable !== null && comparable >= minPrice;
    });
  }

  if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
    const maxPrice = filters.maxPrice;
    temp = temp.filter((l) => {
      const comparable = getComparablePrice(l);
      return comparable !== null && comparable <= maxPrice;
    });
  }

  if (filters.rooms !== undefined && filters.rooms !== "") {
    const wanted = Number(filters.rooms);
    if (Number.isFinite(wanted)) {
      temp = temp.filter((l) =>
        wanted >= 5 ? roomsForListing(l) >= 5 : roomsForListing(l) === wanted
      );
    }
  }

  if (filters.novogradnja) {
    temp = temp.filter((l) => l.novogradnja === true);
  }

  return temp;
}

export function sortListings<T extends RawListing>(
  rows: T[],
  sortBy: string | undefined
): T[] {
  const time = (row: T) => new Date(row.posodobljeno_ob || 0).getTime();
  const sorted = [...rows];
  sorted.sort((a, b) => {
    if (sortBy === "newest") return time(b) - time(a);
    if (sortBy === "price_asc") {
      return (getComparablePrice(a) ?? Infinity) - (getComparablePrice(b) ?? Infinity);
    }
    if (sortBy === "price_desc") {
      return (getComparablePrice(b) ?? -Infinity) - (getComparablePrice(a) ?? -Infinity);
    }
    if (sortBy === "area_desc") return (b.area ?? -Infinity) - (a.area ?? -Infinity);
    // Default: recommended (weight desc, then newest).
    const wDiff = (b.weight ?? 50) - (a.weight ?? 50);
    if (wDiff !== 0) return wDiff;
    return time(b) - time(a);
  });
  return sorted;
}

export function maxComparablePrice(rows: RawListing[]): number {
  let max = 0;
  for (const row of rows) {
    const price = getComparablePrice(row) ?? 0;
    if (price > max) max = price;
  }
  return max;
}

export function paginate<T>(rows: T[], page: number, pageSize: number) {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}
