DROP POLICY IF EXISTS "settings readable by authenticated" ON public.app_settings;

CREATE POLICY "settings readable by admin" ON public.app_settings
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.get_public_settings()
RETURNS TABLE (
  brand_name text,
  broker_topup_enabled boolean,
  broker_address text,
  broker_qr_url text,
  deposit_iban text,
  deposit_bank_name text,
  deposit_bank_beneficiary text,
  deposit_btc_address text,
  deposit_usdt_address text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH me AS (
    SELECT (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.verified)
    ) AS allowed
  )
  SELECT
    s.brand_name,
    s.broker_topup_enabled,
    CASE WHEN me.allowed THEN s.broker_address ELSE '' END,
    CASE WHEN me.allowed THEN s.broker_qr_url ELSE '' END,
    CASE WHEN me.allowed THEN coalesce(s.deposit_iban, '') ELSE '' END,
    CASE WHEN me.allowed THEN coalesce(s.deposit_bank_name, '') ELSE '' END,
    CASE WHEN me.allowed THEN coalesce(s.deposit_bank_beneficiary, '') ELSE '' END,
    CASE WHEN me.allowed THEN coalesce(s.deposit_btc_address, '') ELSE '' END,
    CASE WHEN me.allowed THEN coalesce(s.deposit_usdt_address, '') ELSE '' END
  FROM public.app_settings s, me
  WHERE s.id = 1 AND auth.uid() IS NOT NULL;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_settings() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_public_settings() TO authenticated, service_role;