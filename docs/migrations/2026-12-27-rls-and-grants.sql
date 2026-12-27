-- RLS and grants for public.nepremicnine_oglasi.
-- Applied to the Supabase project adfuejatruobubcjnnqx on 2026-12-27.
--
-- Access model:
--   anon, authenticated  -> SELECT only (policy + table grant)
--   service_role         -> ALL, bypasses RLS (backend scraper and Vercel cron)
--   postgres (owner)     -> ALL, bypasses RLS (backend direct DB via SUPABASE_DB_URI)
--
-- The frontend uses only the publishable key (role anon), so it needs no write access.
-- Backend keys stay in server env only: SUPABASE_URL + SUPABASE_SERVICE_KEY (service_role),
-- and optionally SUPABASE_DB_URI (postgres). Never put those in the frontend or wrangler.jsonc.

ALTER TABLE public.nepremicnine_oglasi ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.nepremicnine_oglasi FROM anon, authenticated;

GRANT SELECT ON public.nepremicnine_oglasi TO anon, authenticated;
GRANT ALL ON public.nepremicnine_oglasi TO service_role;

DROP POLICY IF EXISTS "Dovoli javno branje oglasov" ON public.nepremicnine_oglasi;
DROP POLICY IF EXISTS "javno branje oglasov" ON public.nepremicnine_oglasi;

CREATE POLICY "javno branje oglasov"
  ON public.nepremicnine_oglasi
  FOR SELECT
  TO anon, authenticated
  USING (true);
