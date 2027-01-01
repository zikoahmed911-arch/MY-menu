/*
# Subscriptions: plans, InstaPay payment requests, admin approval

1. Modified Tables
- `stores`: add `subscription_until timestamptz NULL`. NULL or past date = expired.
  New stores get a 14-day trial set at creation (by the app).
  Column-level UPDATE grant: merchants can no longer update ALL columns of their
  store — subscription_until is server-controlled via SECURITY DEFINER RPCs.
2. New Tables
- `admins`: user_id (pk, references auth.users), email. First account to claim
  becomes the app owner/admin.
- `subscription_requests`: merchant payment proofs
  - `id`, `store_id` (FK stores, cascade), `plan_id` text, `months` int,
  - `amount` numeric, `sender_name` text, `reference_note` text (transfer ref),
  - `status` text default 'pending' (pending | active | rejected), `created_at`.
3. New Functions (SECURITY DEFINER)
- `claim_admin_if_first()`: if the admins table is empty, the calling
  authenticated user becomes the first admin. Returns whether caller is admin.
- `approve_subscription(request_id)`: admin-only; marks a pending request active
  and extends that store's subscription_until by the plan months.
- `reject_subscription(request_id)`: admin-only; marks a pending request rejected.
4. Security (RLS)
- admins: SELECT own row only.
- subscription_requests: merchants SELECT/INSERT their own store's requests;
  admins SELECT all and UPDATE (status) via RPC only. Public: no access.
5. Grants
- Revoke table-wide UPDATE on stores from anon and authenticated (public must
  never write stores). Re-grant UPDATE only on merchant-editable columns to
  authenticated: name, logo_url, whatsapp_number, description, theme_color,
  updated_at.
- GRANT SELECT/INSERT/UPDATE on subscription_requests to authenticated;
  GRANT SELECT on admins to authenticated; EXECUTE on the three functions to
  authenticated only.
*/

ALTER TABLE stores ADD COLUMN IF NOT EXISTS subscription_until timestamptz;

REVOKE UPDATE ON stores FROM anon;
REVOKE UPDATE ON stores FROM authenticated;
GRANT UPDATE (name, logo_url, whatsapp_number, description, theme_color, updated_at) ON stores TO authenticated;

CREATE TABLE IF NOT EXISTS admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  plan_id text NOT NULL,
  months integer NOT NULL,
  amount numeric(10,2) NOT NULL,
  sender_name text NOT NULL,
  reference_note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscription_requests_status_idx ON subscription_requests(status);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_requests ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admins TO authenticated;
DROP POLICY IF EXISTS "admins select own" ON admins;
CREATE POLICY "admins select own" ON admins FOR SELECT
TO authenticated USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE ON subscription_requests TO authenticated;
DROP POLICY IF EXISTS "req select own" ON subscription_requests;
CREATE POLICY "req select own" ON subscription_requests FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = subscription_requests.store_id AND stores.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid())
);

DROP POLICY IF EXISTS "req insert own" ON subscription_requests;
CREATE POLICY "req insert own" ON subscription_requests FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = subscription_requests.store_id AND stores.user_id = auth.uid())
);

DROP POLICY IF EXISTS "req update admin" ON subscription_requests;
CREATE POLICY "req update admin" ON subscription_requests FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid())
);

CREATE OR REPLACE FUNCTION claim_admin_if_first()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE admin_count integer;
BEGIN
  SELECT count(*) INTO admin_count FROM admins;
  IF admin_count = 0 THEN
    INSERT INTO admins (user_id, email)
    VALUES (auth.uid(), (SELECT email FROM auth.users WHERE id = auth.uid()))
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid());
END $$;

REVOKE EXECUTE ON FUNCTION claim_admin_if_first() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION claim_admin_if_first() TO authenticated;

CREATE OR REPLACE FUNCTION approve_subscription(request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE req record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  SELECT * INTO req FROM subscription_requests WHERE id = request_id;
  IF req IS NULL OR req.status <> 'pending' THEN
    RAISE EXCEPTION 'invalid request';
  END IF;
  UPDATE subscription_requests SET status = 'active' WHERE id = request_id;
  UPDATE stores
  SET subscription_until = GREATEST(coalesce(subscription_until, now()), now()) + (req.months || ' months')::interval
  WHERE id = req.store_id;
END $$;

REVOKE EXECUTE ON FUNCTION approve_subscription(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION approve_subscription(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION reject_subscription(request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  UPDATE subscription_requests SET status = 'rejected' WHERE id = request_id AND status = 'pending';
END $$;

REVOKE EXECUTE ON FUNCTION reject_subscription(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION reject_subscription(uuid) TO authenticated;
