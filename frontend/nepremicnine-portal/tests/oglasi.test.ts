import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGE_SIZE,
  extractKraj,
  filterListings,
  getComparablePrice,
  getPriceUnit,
  getTotalPrice,
  isValidListing,
  mapTypeGroup,
  maxComparablePrice,
  paginate,
  roomsForListing,
  sortListings,
  type RawListing,
} from '../lib/oglasi.ts';

function makeRow(index: number, overrides: Partial<RawListing> = {}): RawListing {
  const types = ['stanovanje 2-sobno', 'hiša', 'poslovni prostor', 'zemljišče'];
  const statuses = ['Prodaja', 'Oddaja'];
  const locations = ['Ljubljana, Center', 'Maribor', 'Koper', 'Celje'];
  return {
    id: index,
    location: locations[index % locations.length],
    price: 50000 + (index % 300) * 1000,
    area: 20 + (index % 100),
    status: statuses[index % statuses.length],
    type: types[index % types.length],
    site: 'test',
    link: `https://example.com/${index}`,
    image: `https://example.com/${index}.jpg`,
    features: [],
    posodobljeno_ob: new Date(2026, 0, 1 + (index % 300)).toISOString(),
    weight: index % 100,
    ...overrides,
  };
}

test('all valid rows are reachable with page size 30 (regression: 999 cap)', () => {
  const rows = Array.from({ length: 5780 }, (_, i) => makeRow(i + 1));
  const valid = filterListings(rows, {});
  assert.equal(valid.length, 5780);

  const first = paginate(valid, 1, PAGE_SIZE);
  assert.equal(first.total, 5780);
  assert.equal(first.totalPages, 193);
  assert.equal(first.items.length, 30);

  const last = paginate(valid, 193, PAGE_SIZE);
  assert.equal(last.items.length, 20);
  assert.equal(last.page, 193);

  // A page beyond the end clamps to the last page instead of returning empty.
  const clamped = paginate(valid, 9999, PAGE_SIZE);
  assert.equal(clamped.page, 193);
  assert.equal(clamped.items.length, 20);

  const second = paginate(valid, 2, PAGE_SIZE);
  assert.notEqual(second.items[0].id, first.items[0].id);

  // Every row id is seen exactly once across all pages.
  const seen = new Set<number>();
  for (let page = 1; page <= first.totalPages; page++) {
    for (const row of paginate(valid, page, PAGE_SIZE).items) seen.add(row.id);
  }
  assert.equal(seen.size, 5780);
});

test('invalid rows (no price or no location) are filtered out', () => {
  assert.equal(isValidListing({ price: 0, location: 'Ljubljana' }), false);
  assert.equal(isValidListing({ price: 1000, location: 'N/A' }), false);
  assert.equal(isValidListing({ price: 1000, location: ' ' }), false);
  assert.equal(isValidListing({ price: 1000, location: 'Ljubljana' }), true);
  const rows = [makeRow(1, { price: 0 }), makeRow(2, { location: 'N/A' }), makeRow(3)];
  assert.equal(filterListings(rows, {}).length, 1);
});

test('filters work server-side for action, type, location, price range, rooms and newbuild', () => {
  const rows: RawListing[] = [
    makeRow(1, { status: 'Prodaja', type: 'stanovanje 3-sobno', location: 'Ljubljana, Center', price: 200000, area: 70 }),
    makeRow(2, { status: 'Oddaja', type: 'stanovanje 2-sobno', location: 'Maribor', price: 800, area: 55 }),
    makeRow(3, { status: 'Prodaja', type: 'hiša', location: 'Koper', price: 400000, area: 150 }),
    makeRow(4, { status: 'Prodaja', type: 'stanovanje', location: 'Ljubljana, Bežigrad', price: 120000, area: 25, novogradnja: true }),
  ];

  assert.equal(filterListings(rows, { action: 'prodaja' }).length, 3);
  assert.equal(filterListings(rows, { action: 'oddaja' }).length, 1);
  assert.equal(filterListings(rows, { type: 'stanovanje' }).length, 3);
  assert.equal(filterListings(rows, { type: 'hisa' }).length, 1);
  assert.equal(filterListings(rows, { location: 'ljubljana' }).length, 2);
  assert.equal(filterListings(rows, { location: 'center' }).length, 1);
  assert.equal(filterListings(rows, { minPrice: 100000, maxPrice: 250000 }).length, 2);
  assert.equal(filterListings(rows, { rooms: '3' }).length, 1);
  assert.equal(filterListings(rows, { rooms: '2' }).length, 1);
  assert.equal(filterListings(rows, { rooms: '1' }).length, 1);
  assert.equal(filterListings(rows, { rooms: '5' }).length, 1);
  assert.equal(filterListings(rows, { novogradnja: true }).length, 1);
});

test('price per m2 is compared as total price', () => {
  const row = makeRow(1, { price: 2000, area: 60, price_unit: 'per_m2', features: null });
  assert.equal(getPriceUnit(row), 'per_m2');
  assert.equal(getTotalPrice(row), 120000);
  assert.equal(getComparablePrice(row), 120000);
  const rows = [row, makeRow(2, { price: 100000, area: 40 })];
  assert.equal(filterListings(rows, { maxPrice: 110000 }).length, 1);
  assert.equal(maxComparablePrice(rows), 120000);
});

test('sorting orders by price, area, newest and default weight', () => {
  const rows = [
    makeRow(1, { price: 300000, area: 50, weight: 10, posodobljeno_ob: '2026-01-01T00:00:00Z' }),
    makeRow(2, { price: 100000, area: 80, weight: 90, posodobljeno_ob: '2026-02-01T00:00:00Z' }),
    makeRow(3, { price: 200000, area: 30, weight: 50, posodobljeno_ob: '2026-03-01T00:00:00Z' }),
  ];
  assert.deepEqual(sortListings(rows, 'price_asc').map((r) => r.id), [2, 3, 1]);
  assert.deepEqual(sortListings(rows, 'price_desc').map((r) => r.id), [1, 3, 2]);
  assert.deepEqual(sortListings(rows, 'area_desc').map((r) => r.id), [2, 1, 3]);
  assert.deepEqual(sortListings(rows, 'newest').map((r) => r.id), [3, 2, 1]);
  assert.deepEqual(sortListings(rows, undefined).map((r) => r.id), [2, 3, 1]);
});

test('type groups, rooms and location helpers', () => {
  assert.equal(mapTypeGroup('stanovanje'), 'stanovanje');
  assert.equal(mapTypeGroup('hiša'), 'hisa');
  assert.equal(mapTypeGroup('poslovni prostor'), 'poslovni');
  assert.equal(mapTypeGroup('zemljišče'), 'zemljisca' === 'zemljisca' ? 'zemljisce' : 'zemljisce');
  assert.equal(mapTypeGroup('vikend'), 'vikend');
  assert.equal(roomsForListing({ type: 'garsonjera', area: 100 }), 1);
  assert.equal(roomsForListing({ type: 'stanovanje 4-sobno', area: 20 }), 4);
  assert.equal(roomsForListing({ type: 'stanovanje', area: 70 }), 3);
  assert.equal(extractKraj('Ljubljana, Center'), 'Ljubljana');
  assert.equal(extractKraj('Koper - okolica'), 'Koper');
});
