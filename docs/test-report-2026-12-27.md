# Test report — vesta.si (2026-12-27)

Tested: live site <https://estate.pecar.space> and repo `Jonontop/NepremicnineApp` at `main` (`04862a1`). No application code was changed; this report is the only change.

Environment: Linux sandbox, Python 3.12.3, Node 24.22.1, Next.js 16.2.6, Chromium (Playwright) 1280×900 and 390×844. Live timings are from this sandbox (not Slovenia), 5 runs each. Tests ran 2026-12-27 ~21:55–22:30 UTC.

**The live site is not a static export.** `next.config.ts` has no `output: "export"`. The live server is Next.js on Cloudflare Workers (OpenNext); `/api/properties` is dynamic and returns real data. **Live** = observed on `estate.pecar.space`; **Local** = `next build` + `next start -p 3100` with the public Supabase vars from `wrangler.jsonc`.

## 1. Summary scorecard

| Area | Result | Score |
|---|---|---|
| Backend `pytest` | 92/92 passed, 5.60 s | PASS |
| Python `compileall` | Pass | PASS |
| Frontend `eslint` | Pass, no warnings, 7 s | PASS |
| Frontend `tsc --noEmit` | Pass, 6 s | PASS |
| Frontend `next build` | Pass, 17 s, 13/13 pages | PASS |
| `/api/properties` (live) | 200; filters ignored; pagination breaks search | PARTIAL |
| `/api/scraper-health` (live) | **no response after 150 s**; `/dashboard` + `/admin` stuck loading | FAIL |
| Supabase table reachable | Yes, 5,787 rows counted directly | PASS |
| Data quality/freshness | 5 days stale, 0 novogradnja, 257 foreign rows, bad prices, dead links, broken images | FAIL |
| Security (public key) | Publishable key can **write** to the table (PATCH→204, POST `[]`→201) | FAIL |
| Speed | HTML fast; stats 3.66 s avg; health endpoint unusable live | PARTIAL |
| Desktop UI | Search/filters/sort/pagination/modal work; search shows 999 of 5,780; no map | PARTIAL |
| Phone UI (390 px) | No horizontal overflow; filters take 525 px before results; modal a11y gaps | PARTIAL |
| Language SL/EN | Most UI switches; `<html lang>` stays `sl`; TOS/privacy stay Slovene | PARTIAL |
| Portal links / detail pages | No internal detail pages; 15 of 35 checkable external links are 404/410 | FAIL |
| Frontend tests | None exist (no test script/files) | GAP |

**Overall: not production-ready.**

## 2. What was tested and how

1. Local checks: Python venv + `pytest` + `compileall`; `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build` with public Supabase env vars.
2. API: curl on `/api/properties` (limit, offset, orderBy, view, bogus params, POST/OPTIONS), `/api/scraper-health`, unknown path; direct PostgREST queries for counts/profiling and safe 0-row write probes.
3. Speed: 5 curl runs per URL; Playwright navigation/resource timing; asset and image fetches.
4. Browser (live Chromium): home form, filters (action/type/location/rooms/price), all 5 sorts, layout toggle, pagination, modal/ETN, language, theme, favourites, dropdown, 404, about/faq/tos/privacy/dashboard/admin, mobile 390×844, keyboard/Escape, console/network.
5. Code review of frontend/backend; lines from `main` (`04862a1`).
6. Link/image sampling: 5 listing links per site; one image per host, plus host row counts.

## 3. Results

### 3.1 Automated checks (local)

| Check | Result | Time |
|---|---|---|
| `python -m pytest` | **92 passed, 0 failed** | 5.60 s |
| `python -m compileall -q .` | pass | <1 s |
| `npm run lint` | pass, no output | 7 s |
| `npx tsc --noEmit` | pass | 6 s |
| `npm run build` | pass; compiled 6.7 s, TS 6.5 s, 13/13 pages 313 ms | 17 s |

Build routes: `/`, `/_not-found`, `/about`, `/admin`, `/faq`, `/privacy`, `/search`, `/tos` static; `/api/properties`, `/api/scraper-health` dynamic. Coverage gaps: frontend has no tests; CI runs only lint/tsc/build. Backend offline tests cover normalizers, models, base scraper, registry and two fixtures (si21, mesto); 7 scrapers have no offline tests. `test_fast.py`/`test_scrapers.py` are manual network scripts, not in CI.

### 3.2 API and database

**Table reachable:** yes, direct PostgREST count with publishable key → `content-range: */5787` (HTTP 206).

**`GET /api/properties` — live**

| Request | Status | Result |
|---|---|---|
| default | 200 | 50 raw rows, 28,237 B |
| `limit=5` / `limit=0` / `limit=2000` | 200 | 5 rows / clamped to 1 / capped at 1000 raw → **999 rows** after filter |
| `limit=abc` / `offset=-5&limit=2` / `offset=999999&limit=5` | 200 | 50 rows / offset clamped 0 / `[]` |
| `orderBy=weight_desc&limit=3` / `orderBy=bogus` | 200 | ordered / falls back to newest |
| `view=home&limit=3` / `view=bogus` / `view=stats` | 200 | mapped / falls back raw / aggregate (325 B) |
| `type=stanovanje&location=Ljubljana&minPrice=999999999` | 200 | **ignored** — same 50 rows; no server-side filter/search |
| `POST` / `OPTIONS` | 405 / 204 | no body / CORS preflight |
| `GET /api/nope` | 404 | HTML page, not JSON |
| `GET /api/scraper-health` **live** | **timeout** | no response after 150 s (also 30 s timeout) |
| `GET /api/scraper-health` **local** | 200 | 1,887 B in **25.72 s** |
| `POST /api/scraper-health` | 405 | |

No auth exists on either route; every GET is anonymous. No rate limit, no server-side pagination total. Supabase errors return `{"error": message}` with 500 (path present, not triggered).

**Write probe with public key (no data changed):** `PATCH /rest/v1/nepremicnine_oglasi?link=eq.__rls_probe_does_not_exist__` body `{"area":0}` → **204**; `POST` body `[]` → **201**. The publishable key (shipped in the browser bundle and `wrangler.jsonc`) can update rows, most likely insert/delete too. No effective RLS write block.

**Data profile (all 5,787 rows):**

- Last update `max(posodobljeno_ob)` = **2026-12-22 21:07:59 UTC** (5 days before test). Status: prodaja 4,175 · oddaja 1,612 · **potečeno 0**.
- Sites: siol 4,012 · si21 724 · mesto 368 · ljubljana 183 · abc 162 · galea 120 · insa 110 · simobilia 87 · solterra 19 · `ABC Nepremičnine` 2 (old key, last update 2026-05-27).
- **novogradnja = true: 0**; `leto_izgradnje` set 856; `is_sponsored` all false.
- Weight: 100: 5,497 · 90: 178 · 80: 1 · 60: 101 · 50: 10 → **95.0% "premium"** (`weight >= 80`).
- Price: min 0, max 34,780,000 €, median 197,000 €; 1 row ≤ 0; 427 rows `per_m2`. Anomalies: 34 rent rows > 50,000 €; 17 sale rows < 500 € (7 €, 11 €, 12 €); per-m² up to 2,250,000 and 927,639 €/m².
- Area: 188 rows ≤ 0; median 94.79 m².
- Images: 111 empty; 7 malformed (`https:/p/elementi/no_image_new.png`); **1,092 rows on `slike.nepremicnine.si21.com` → HTTP 403 Cloudflare challenge**; 125 duplicate image URLs.
- Locations: 6 missing (all si21); **257 foreign** (mesto 167, si21 60, ljubljana 23, siol 4, abc 3) — Ciper 83, Paphos 71, Umag 69, Splitsko-dalmatinska/Milna, Donja Stubica.
- Per site: siol p≤0 1, area≤0 20, oddaja 1,014; si21 area≤0 96, no image 4, no location 6, oddaja 367; mesto oddaja 68; ljubljana oddaja 73; abc **no image 87**, oddaja 41; galea area≤0 23, oddaja 22; insa area≤0 21, oddaja 21; simobilia area≤0 20, oddaja 6; solterra area≤0 8, **no image 19**.

### 3.3 Speed (live)

| URL | Avg s | Slowest s | Size raw |
|---|---|---|---|
| `/` | 0.520 | 0.732 | 29,850 B |
| `/search` | 0.252 | 0.419 | 16,052 B |
| `/about` | 0.357 | 0.685 | 18,609 B |
| `/faq` | 0.316 | 0.631 | 22,105 B |
| `/tos` | 0.221 | 0.584 | 25,726 B |
| `/privacy` | 0.132 | 0.169 | 25,646 B |
| `/dashboard` / `/admin` | 0.129 / 0.214 | 0.164 / 0.563 | ~16,000 B |
| `/nonexistent-xyz` (404) | 0.121 | 0.143 | 16,608 B |
| `/api/properties` (default 50) | 0.462 | 0.688 | 28,237 B |
| `?limit=5` / `?limit=50` | 0.434 / 0.403 | 0.557 / 0.504 | 2,827 / 28,237 B |
| `?limit=1000` | 0.698 | 0.975 | 567,160 B |
| `?view=home&limit=6` | 0.426 | 0.466 | 3,174 B |
| `?view=stats` | **3.660** | **4.572** | 325 B |
| `/api/scraper-health` live | no response | >150 s | — |
| `/api/scraper-health` local | 25.72 s (one run) | 25.72 s | 1,887 B |

Browser home (live): TTFB 52 ms, DCL 105 ms, load 106 ms; then `view=home` fetch **1,009 ms** and `view=stats` fetch **5,434 ms** (stats stay empty ~5.4 s; network idle ~6.1 s). `/search` "Najdeno" ready in 1,115 ms, but only because the fetch loop stops after the first page (P0-1).

**Bundle:** local `.next/static` 1,056,596 B (JS 843,717 B, CSS 41,516 B). Live home references 16 assets (12 JS, 1 CSS, 3 WOFF2): 853,971 B raw; with br/gzip ~245 KiB JS + 9.1 KB CSS + 44.5 KB fonts (~305 KB total). Largest chunks 226 KB, 137 KB, 112 KB, 82 KB.

**Images (3 runs per host, first listing per site):**

| Host | Result | Avg | Size |
|---|---|---|---|
| siol `arvio-propertyhub-prod.b-cdn.net` | 200 | 0.41 s | 25.6 KB |
| mesto `bunny.100m2.si` | 200 | 0.27 s | 178 KB |
| insa `www.insa.si` | 200 | 0.75 s | 173 KB |
| galea/si21 `slike.nepremicnine.si21.com` | **403 challenge** | 0.23 s | 5 KB HTML |
| simobilia | 301 redirect (not followed) | 1.26 s | 0 |
| abc `https:/p/...` | DNS error | 0.01 s | 0 |

**Slow queries:** `view=stats` (`route.ts:285-355`) selects `*` for 50 rows, runs two head counts, then downloads the **whole table twice** in 1000-row pages (locations, then type/status) on every request, no cache. `scraper-health` runs ~8 sequential PostgREST calls per site × 9 sites + extras (~80–100 round trips), no cache.

### 3.4 Button and UI/UX tests (live Chromium)

**Home (1280×900):** stats 5,787 / 0 / 2,029; 4 category cards; 6 "premium" cards. Search card type/location/rooms/price builds `/search?type=hisa&location=Maribor&minPrice=100000&rooms=2` and applies all filters correctly (result 0, matches DB). Category links work but numbers disagree with search. "Novogradnje" nav link shows **8** listings, stat says **0**, DB has 0. **3 of 6 card images broken** (si21 host, `net::ERR_BLOCKED_BY_ORB`). Titles show raw types ("flat", "house"). "Podrobnosti" opens external agency page in new tab. Heart "Shrani oglas" toggles `aria-pressed` but **resets on reload**. Theme toggle works and persists. Language toggle works here. "Ponudba nepremičnin" dropdown opens/closes on outside click but **stays open on Escape**. No console errors except image failures.

**Search (`/search`, 1280×1024):**
- Initial: **"Najdeno 999 oglasov · stran 1/34"**, 30 cards (DB valid rows 5,780).
- Action: Vse/Prodaja/Oddaja work; Oddaja → 336 (DB 1,612). Type: Stanovanje 691 (DB 3,027), Hiša 195 (DB 1,292), Vikend 2 (DB 4). Location dropdown 246 options grouped by region, works (Ljubljana 348) but contains **region names as towns** (e.g. "Gorenjska" under Gorenjska and Ostalo). Rooms 2 → 198.
- Price slider works, but max = **50,650,000 €**, step 10,000 € (`search/page.tsx:276,399-404`), midpoint label "25.325.000 €"; fine selection around 100k–400k is impossible. Max 200k → 478.
- All 5 sorts re-sort: price asc starts **7 €, 7 €, 7 €** ("Business · Oddaja · 127 m²"); price desc starts **927.639 €/m²**; area desc 2,325 m².
- Layout toggle grid↔list works. Pagination works (page 2 differs, "stran 2/34"); buttons 1–7 only, no ellipsis/last (`search/page.tsx:746`).
- Filters **not written to URL** (stays `/search`). "Ponastavi filtre" resets state but not URL params; reload re-applies old filters.
- **No map**: no panel, button, Leaflet script or DOM match (`hasMap: false`), although `TODO.md:9` and `implementation_plan.md:46,63-68` mark it done.
- "Oglej oglas" modal shows location/region/photo/area/source/price/€/m²/ETN (e.g. avg 6,547 €/m², +12.0%, reference 176,769 €, GURS tax base). Backdrop click and close button close it. **No `role="dialog"`/`aria-modal`, focus stays on the trigger, Tab goes to page buttons behind overlay, Escape does not close** (`search/page.tsx:783+`). EN mode still shows "Flat · Prodaja". Filter toggle buttons lack `aria-pressed` (`:518+`). First page had 15+ si21 image failures.

**Language:** EN switches navbar, home, search filters/sort, modal labels, about, FAQ, 404; persists. `<html lang>` stays **sl** on all pages (`layout.tsx:68`). `/tos` and `/privacy` stay Slovenian in EN; "Zadnja posodobitev" always shows build date (`new Date()`).

**Other pages:** `/about`, `/faq`, `/tos`, `/privacy` 200 and render; nav/footer links work. `/dashboard` and `/admin` 200 shell then **stuck on "Nalagam podatke ..."** (health API never answers); both are public/unauthenticated. Custom 404 works (status 404, SL/EN). `mailto:info@vesta.si` works.

**External link sample (5/site):** galea 404,404,404,200,200; siol 410,410,200,200,200; ljubljana 404,404,200,404,200; mesto 404×5; insa 200×5; simobilia 200×5; solterra 404,404,200,200,200; si21 403×5 and abc 403×5 (Cloudflare blocks scripts); old `ABC Nepremičnine` 403,403. **15 of 35 checkable links (43%) are 404/410**, and DB `potečeno` = 0.

**Phone 390×844:** no horizontal overflow (`scrollWidth 382`) on home, search, modal. Hamburger shows; menu opens with all links. Home stacks cleanly; search filter block is **525 px tall** before first result; pagination wraps. Modal fits with internal scroll and visible close. Same a11y gaps. Screenshots reviewed; no clipping/overlap seen.

**Contrast (AA normal text 4.5:1):** `--ink-3 #8a8174` = 3.71:1 on surface, **3.41:1 on paper**, 3.06:1 on raised; `--accent-bright #c2651f` on paper 3.60:1; dark `--ink-3` 4.16–4.41:1; `--ink-2` (7.35:1) and `--accent` (5.55–6.04:1) pass.

## 4. Prioritised problems (reproduce → change)

### P0 — broken

**P0-1. Search shows only 999 of 5,780 valid ads (83% hidden).**
Repro: open `/search` → "Najdeno 999 · stran 1/34"; compare home 3,035 Stanovanja. `/api/properties?limit=1000&offset=0` returns 1,000 raw rows, filtered to **999**; `search/page.tsx:386` does `if (page.length < pageSize || ...) break;` and stops. `offset=1000` does return 1,000 rows.
Change: filter in SQL before `range` (`price > 0`, location not empty/N/A) and return `total`/`hasMore`; or loop until a truly empty page; remove the `< pageSize` stop. Add a regression test.

**P0-2. Live `/api/scraper-health` never responds; `/dashboard` and `/admin` hang.**
Repro: `curl --max-time 150 https://estate.pecar.space/api/scraper-health` → timeout, 0 bytes (twice); local build answers in 25.72 s; dashboard stuck at "Nalagam podatke ...".
Cause: `app/api/scraper-health/route.ts:62-138` — ~8 sequential queries per site × 9 sites + extras, no cache.
Change: one/two SQL aggregates (RPC/view `group by site`), or `Promise.all` with limited concurrency; cache 5–15 min; return partial data on timeout; verify on the Worker.

**P0-3. Public Supabase key can write.**
Repro: PATCH nonexistent link → 204; POST `[]` → 201 (no rows changed). Anyone can alter/delete listings via PostgREST.
Change: enable RLS with only SELECT policies for anon/authenticated as `docs/DATABASE.md` says; verify PATCH/POST/DELETE return 401/403 with publishable key.

**P0-4. Most images broken (1,092 rows on 403 host, 7 malformed URLs, 3/6 home cards).**
Repro: `/` shows 3 broken si21 cards; `curl -I` `slike.nepremicnine.si21.com` → 403 + `cf-mitigated: challenge`; abc URLs `https:/p/elementi/no_image_new.png` → DNS error; 111 rows empty (abc 87, solterra 19).
Change: stop hotlinking — cache/proxy via own storage or Cloudflare Images, or download at scrape time; add `onError` fallback to placeholder; fix abc URL; drop/repair 403 hosts during scrape.

**P0-5. Data 5 days stale; dead links never removed (43% sampled checkable).**
Repro: max update 2026-12-22 21:07 UTC; `potečeno` 0; mesto 5/5 404, ljubljana 3/5, galea 3/5, siol 2/5, solterra 2/5.
Cause: `backend/main.py:75` repair only checks rows with missing price/image; Vercel cron `backend/api/scrape.py:28-55` saves only — never calls repair/dedupe (`main.py:350,353`). Twice-daily schedule made no update since 22 Dec.
Change: verify cron/env; add freshness job that rechecks/expires old rows (404/410 → `potečeno`); call repair+dedupe from cron; hide expired from all lists/counts; show last update in UI.

### P1 — bad

**P1-6. Counts disagree:** home 3,035 / 1,294 / 1,154 vs search 691 / 195 / 336 and total 999; Novogradnje badge 0, filter 8, DB 0. Cause: P0-1 plus separate stats aggregation (`route.ts:351-352`) and newbuild text hack `features` contains "novo" (`search/page.tsx:434`). Fix P0-1, compute all counts from one DB source, filter novogradnja by the boolean after scrapers set it.

**P1-7. Bad data:** 257 foreign listings despite "po Sloveniji"; 7–12 € rents; 2.25M €/m²; 34 rents >50k; 17 sales <500; 188 area ≤0; 6 no location; 125 duplicate images; 0 novogradnja; weight 100 on 95% (premium meaningless); old `ABC Nepremičnine` key. Check `siol.py:45-72` (price/`clean_area(meta_text)`), `si21.py:29-37` (JSON-LD price/unit, month handling), `main.py:249-270` (only rejects ≤0, no bounds/country/area checks), dedupe not running. Add sanity checks (price range by status/type, area plausible, Slovenia-only location), fix parsers, re-scrape, backfill weight/novogradnja, clean old key.

**P1-8. Map missing** though marked done. Implement or uncheck TODO and fix plan; if built, use privacy-friendly tiles and require coordinates (not in DB today).

**P1-9. Slow stats + whole-table client fetch:** stats 3.66 s avg (5.43 s in browser) for 325 B; after P0-1 fix `/search` downloads all ~5,780 rows (~3.4 MB JSON). Move filter/sort/pagination to SQL, return total, cache stats, stop `select("*")` (`route.ts:268`).

**P1-10. Accessibility:** modal lacks role/aria-modal/focus move/trap/Escape; filter toggles lack `aria-pressed`; `<html lang>` fixed `sl` (`layout.tsx:68`); rooms group has no fieldset/legend; dropdown ignores Escape; contrast 3.41–3.71:1 and 3.60:1. Add dialog semantics + focus handling, `aria-pressed`/radio, dynamic `lang`, `fieldset`, darker tokens ≥4.5:1. (Screen readers not tested.)

**P1-11. Filters not in URL; reset leaves stale params.** Pick Hiša → URL stays `/search`; `/search?type=vikend&location=Maribor` → reset → URL unchanged, reload returns no results. Sync state with `router.replace` and clear params on reset.

**P1-12. Price slider unusable:** max 50,650,000 €, step 10,000 € (`search/page.tsx:276,399-404`), midpoint 25.3M. Use percentile/fixed cap, smaller steps or log scale, sync numeric inputs, handle max<min.

**P1-13. Homepage mapping wrong:** `title` "flat"/"land", `city` defaults to "Ljubljana" for unknown locations, land shown as apartment (1-room), premium = weight≥80 on 95% rows (`route.ts:101-121,158-166,177`). Translate types SL/EN, do not default to Ljubljana, map land/garage/other, curate premium.

**P1-14. Public admin surface + possibly open scraper:** `/dashboard` and `/admin` public; `backend/api/scrape.py:17-19` `_authorized` returns True when `CRON_SECRET` unset, plain `in` compare. Protect pages; fail closed on secret; constant-time compare; POST only.

**P1-15. Test gaps:** no frontend tests; 7/9 scrapers lack offline tests; no API/RLS tests. Add unit tests for filter/sort/pagination loop, mocked API route tests, fixture tests per scraper, deploy smoke test.

### P2 — polish

- **16.** Pagination 1–7 only, no ellipsis/last page (`search/page.tsx:746`).
- **17.** Location dropdown mixes regions/towns (`extractKraj`, `search/page.tsx:82-85`).
- **18.** Novogradnje uses "novo" text hack (`search/page.tsx:434`).
- **19.** Favourites don't persist (`page.tsx:244-247,568-576`).
- **20.** Raw English labels on cards, "Prodaja" in EN modal, missing spaces in category accessible names ("Prodaja135"), TOS/privacy untranslated and "last updated" always today.
- **21.** SEO: `metadataBase` is `smartnepremicnine.si` (`layout.tsx:28`), canonical `/` on all pages, no per-page metadata/OG.
- **22.** Unknown `/api/*` returns HTML 404, not JSON.
- **23.** Stats location count includes expired rows (`route.ts:306-325`).
- **24.** `KNOWN_SITES` misses old `ABC Nepremičnine` (`scraper-health/route.ts:16`).
- **25.** Image dedupe keeps cheapest per image (`main.py:39-47`) — can delete legitimate ads sharing a placeholder.
- **26.** Images `unoptimized` (`next.config.ts:5`, `search/page.tsx:678,803`); cards load 173–178 KB originals. Use Cloudflare `IMAGES` binding/sized variants.

## 5. Measured speeds table

| Measurement | Avg | Slowest | Notes |
|---|---|---|---|
| Live `/` HTML (5 runs) | 0.520 s | 0.732 s | shell only |
| Live `/search` HTML (5 runs) | 0.252 s | 0.419 s | shell only |
| `/api/properties` default (5) | 0.462 s | 0.688 s | 50 rows, 28 KB |
| `/api/properties?limit=1000` (5) | 0.698 s | 0.975 s | 567 KB raw, only 999 rows |
| `/api/properties?view=stats` (5) | **3.660 s** | **4.572 s** | full-table scan twice |
| `/api/scraper-health` live | no response | >150 s | local `next start` 25.72 s |
| Home TTFB / DCL / load | 52 / 105 / 106 ms | — | network idle ~6.1 s |
| Fetch `view=home&limit=6` | 1,009 ms | — | browser |
| Fetch `view=stats` | 5,434 ms | — | browser |
| `/search` ready ("Najdeno") | 1,115 ms | — | current early exit |
| Home assets (16 files) | — | 0.36 s/file | 854 KB raw, ~305 KB compressed |
| Image siol / mesto / insa | 0.41 / 0.27 / 0.75 s | 0.47 / 0.49 / 0.78 s | 25.6 / 178 / 173 KB, 200 |
| Image galea+si21 host | 0.23 s | 0.24 s | **403 challenge** |
| Image simobilia | 1.26 s | 1.53 s | 301 not followed |
| Image abc malformed | 0.01 s | 0.02 s | DNS error |

Bundle: `.next/static` 1,056,596 B (JS 843,717, CSS 41,516); live home raw 853,971 B; compressed ~245 KiB JS + 9.1 KB CSS + 44.5 KB fonts.

## 6. Code review findings (file:line)

1. `app/search/page.tsx:386` — stops paging when filtered page < 1,000 → 999 cap (P0-1).
2. `app/api/properties/route.ts:268,285` — `select("*")`, filters after `range`; page shrinks and offsets drift; no server-side filters.
3. `app/api/properties/route.ts:289-355` — stats: sequential counts + two full-table `fetchAllRows` scans, no cache.
4. `app/api/scraper-health/route.ts:62-138` — ~8 sequential queries per site, no cache → live timeout.
5. `app/api/properties/route.ts:101-121,158-166,177,188` — city defaults to Ljubljana, land→apartment, raw titles, premium 95%, novogradnja unused.
6. `app/search/page.tsx:276,399-404` — slider max from data (50.65M), step 10k.
7. `app/search/page.tsx:454,653` — filter state/reset not synced to URL.
8. `app/search/page.tsx:671-678,783-860` — unoptimized images; modal a11y/Escape; untranslated status.
9. `app/layout.tsx:28,43-45,68` — wrong `metadataBase`, canonical `/`, fixed `lang="sl"`.
10. `app/globals.css:16,22` — `--ink-3`, `--accent-bright` fail 4.5:1.
11. `backend/main.py:75` — repair only missing price/image; no dead-link revalidation.
12. `backend/main.py:39-47` — dedupe by image keeps cheapest (risk of deleting valid ads); 125 dup images remain.
13. `backend/api/scrape.py:28-55` — cron path never calls repair/dedupe; `_authorized` (`:17-19`) open if no secret.
14. `backend/scrapers/siol.py:45-72` — price/`clean_area(meta_text)` produce bad per-m² and area ≤0 rows.
15. `backend/scrapers/si21.py:29-37` — rents 7–12 € in DB; price/unit month handling and sanity missing.
16. `backend/main.py:249-270` — save validation lacks bounds/country/area checks.
17. `app/admin/page.tsx`, `app/dashboard/page.tsx` — public dashboards.
18. `app/api/scraper-health/route.ts:16` — `KNOWN_SITES` misses old ABC key.

## 7. What could not be tested and why

- **Worker internals/logs:** no Cloudflare access; health timeout observed, exact limit (CPU/subrequests) inferred from 25.7 s local and ~100 serial calls. Check Cloudflare logs.
- **Supabase policies:** no admin/DB access; write access inferred from 0-row PATCH/empty POST; no real rows changed. Confirm policies in dashboard.
- **Full live scraper contracts:** `test_fast.py` / `test_scrapers.py` not run — long network runs, DB checks need service key; did not write to production.
- **Backend production/cron:** no `SUPABASE_DB_URI`/service key; could not see why last update was 22 Dec. Check Vercel cron history/env.
- **"With auth" tests:** app has no auth on any route; all anonymous. `api/scrape.py` secret path reviewed, not called.
- **si21/abc links/images in a real browser:** 403 Cloudflare challenge to scripts; may load for normal visitors. Dead-link rate covers only measurable sites.
- **Simobilia image:** spaces in URL, script did not follow 301; browser likely encodes it. Not visually verified.
- **Real phone/Safari/Firefox/screen readers:** Chromium 1280×900 and 390×844 only; touch dragging and iOS safe areas untested.
- **ETN accuracy:** displayed and computed from comparables; not validated against GURS data (app labels it computed).

## 8. Files touched

Only `docs/test-report-2026-12-27.md`. No application code, data or config changed.
