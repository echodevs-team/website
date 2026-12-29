ALTER TABLE public.admin_users
  ADD COLUMN auth_revision uuid NOT NULL DEFAULT gen_random_uuid();

-- Pre-upgrade sessions have no guarantee that they were issued from the
-- current account state. Require a fresh sign-in at cutover.
DELETE FROM public.admin_sessions;

CREATE FUNCTION public.rotate_admin_auth_revision() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- The account row is locked by UPDATE before this trigger runs. Match the
  -- issuance lock order: first the account row, then the session table rows.
  NEW.auth_revision := gen_random_uuid();
  DELETE FROM public.admin_sessions WHERE user_id = OLD.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_users_rotate_auth_revision
BEFORE UPDATE OF password_hash, disabled_at ON public.admin_users
FOR EACH ROW EXECUTE FUNCTION public.rotate_admin_auth_revision();
