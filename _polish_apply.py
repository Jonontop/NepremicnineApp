from pathlib import Path

root = Path(".")
fe = root / "frontend/nepremicnine-portal/app"


def replace_once(path: Path, old: str, new: str) -> str:
    text = path.read_text()
    assert old in text, f"pattern not found in {path}"
    path.write_text(text.replace(old, new, 1))
    return path.read_text()


# README: document CRON_SECRET and Vercel cron env vars
README_OLD = """| `SUPABASE_SERVICE_KEY` | da* | service-role ključ (samo strežnik, nikoli v frontend) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | ne | poročila o izločenih oglasih |
| `ADMIN_EMAIL` | ne | prejemnik poročil (privzeto `podpora@smartnepremicnine.si`) |

\\* Potrebujete vsaj enega od: `SUPABASE_DB_URI` **ali** (`SUPABASE_URL` + `SUPABASE_SERVICE_KEY`)."""

README_NEW = """| `SUPABASE_SERVICE_KEY` | da* | service-role ključ (samo strežnik, nikoli v frontend) |
| `CRON_SECRET` | za Vercel cron | skrivni niz; `/api/scrape` ga zahteva v `Authorization: Bearer <secret>` (ali `?token=`). Brez njega endpoint vrne 401 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | ne | poročila o izločenih oglasih |
| `ADMIN_EMAIL` | ne | prejemnik poročil (privzeto `podpora@smartnepremicnine.si`) |

\\* Potrebujete vsaj enega od: `SUPABASE_DB_URI` **ali** (`SUPABASE_URL` + `SUPABASE_SERVICE_KEY`).

#### Vercel cron (`/api/scrape`)

`backend/vercel.json` kliče `/api/scrape` dvakrat dnevno (04:00 in 16:00 UTC). Za poln pipeline (scrape → maintenance: repair, image cleanup, expiry, dedupe) nastavi v Vercel projektu (Production in Preview) te strežniške spremenljivke:

| Spremenljivka | Namen |
|---------------|-------|
| `CRON_SECRET` | Skrivnost, ki jo Vercel cron pošlje v glavi `Authorization`. Brez nje endpoint zavrne vse (401). |
| `SUPABASE_DB_URI` | Neposredna PostgreSQL povezava za repair, image cleanup, expiry in dedupe. |
| `SUPABASE_URL` | Supabase projekt URL za REST pisanje. |
| `SUPABASE_SERVICE_KEY` | Service-role ključ (samo strežnik). |

Neobvezne meje pipeline-a: `REPAIR_BATCH_SIZE`, `EXPIRY_BATCH_SIZE`, `DEDUPE_BATCH_SIZE`, `IMAGE_CLEAN_BATCH_SIZE`, `EXPIRY_MAX_AGE_DAYS`, `EXPIRY_WORKERS`, `MAINTENANCE_BUDGET_SECONDS` (privzeto 60). Opis je tudi v `backend/.env.example`."""

replace_once(root / "README.md", README_OLD, README_NEW)

# DATABASE docs: mention CRON_SECRET in setup checklist
DB_OLD = "4. Backend: v `backend/.env` vpiši `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` in (za repair/dedupe) `SUPABASE_DB_URI`."
DB_NEW = "4. Backend: v `backend/.env` vpiši `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` in (za repair/dedupe) `SUPABASE_DB_URI`. Za Vercel cron dodaj še `CRON_SECRET` (glej `README.md` → Vercel cron)."
replace_once(root / "docs/DATABASE.md", DB_OLD, DB_NEW)

# Search page: aria-pressed on action filter buttons
SEARCH_OLD = """                  <button
                    key={value}
                    onClick={() => handleFilterChange('action', value)}"""
SEARCH_NEW = """                  <button
                    key={value}
                    type="button"
                    aria-pressed={filters.action === value}
                    onClick={() => handleFilterChange('action', value)}"""
replace_once(fe / "search/page.tsx", SEARCH_OLD, SEARCH_NEW)

# Home page: move client page into HomePage.tsx, wrap it with a server page that sets canonical
src = fe / "page.tsx"
home = src.read_text()

HOME_TYPE_OLD = """                {searchTypeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSearchType(opt.id)}"""
HOME_TYPE_NEW = """                {searchTypeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={searchType === opt.id}
                    onClick={() => setSearchType(opt.id)}"""

HOME_ROOMS_OLD = """                <div>
                  <span className="mb-1.5 block text-[12px] font-medium text-ink2">{t.rooms}</span>
                  <div className="grid h-10 grid-cols-5 gap-1 rounded-lg border border-line bg-raised p-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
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
                </div>"""

HOME_ROOMS_NEW = """                <fieldset>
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
                </fieldset>"""

assert HOME_TYPE_OLD in home, "home type block not found"
assert HOME_ROOMS_OLD in home, "home rooms block not found"
home = home.replace(HOME_TYPE_OLD, HOME_TYPE_NEW, 1).replace(HOME_ROOMS_OLD, HOME_ROOMS_NEW, 1)
(fe / "HomePage.tsx").write_text(home)

wrapper = """import type { Metadata } from "next";
import HomePage from "./HomePage";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function Page() {
  return <HomePage />;
}
"""
src.write_text(wrapper)
print("polish applied")
