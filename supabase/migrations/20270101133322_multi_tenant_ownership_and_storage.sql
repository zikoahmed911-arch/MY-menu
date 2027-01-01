/*
# Convert app to multi-tenant: per-merchant ownership + logo storage bucket

1. Modified Tables
- `stores`: add `user_id uuid NULL DEFAULT auth.uid()` referencing auth.users.
  Every NEW store created by a signed-in merchant is automatically owned by them.
  Existing demo rows keep NULL (owned by nobody, publicly readable, cannot be
  edited through the app) — merchants create their own store after signing up.
  Nullable (not NOT NULL) because auth.uid() is NULL for the pre-existing demo
  row and for any row created without a session.
2. Security (RLS)
- stores: SELECT public (the customer menu reads it); INSERT/UPDATE/DELETE owner
  only (auth.uid() = user_id).
- categories: SELECT public; writes owner-scoped through the parent store.
- products: SELECT public; writes owner-scoped through category -> store.
3. Storage
- Create public bucket `store-assets` for merchant logo uploads.
- Storage policies: public read; authenticated insert/update/delete only inside
  their own folder `store-assets/<uid>/...`.
4. Notes
- Grants unchanged (already granted in the first migration); RLS now narrows
  writes to owners.
*/

ALTER TABLE stores ADD COLUMN IF NOT EXISTS user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS stores_user_id_idx ON stores(user_id);

DROP POLICY IF EXISTS "stores_select" ON stores;
CREATE POLICY "stores_select" ON stores FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "stores_insert" ON stores;
CREATE POLICY "stores_insert" ON stores FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "stores_update" ON stores;
CREATE POLICY "stores_update" ON stores FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "stores_delete" ON stores;
CREATE POLICY "stores_delete" ON stores FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_select" ON categories;
CREATE POLICY "categories_select" ON categories FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "categories_insert" ON categories;
CREATE POLICY "categories_insert" ON categories FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = categories.store_id AND stores.user_id = auth.uid())
);

DROP POLICY IF EXISTS "categories_update" ON categories;
CREATE POLICY "categories_update" ON categories FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = categories.store_id AND stores.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = categories.store_id AND stores.user_id = auth.uid())
);

DROP POLICY IF EXISTS "categories_delete" ON categories;
CREATE POLICY "categories_delete" ON categories FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = categories.store_id AND stores.user_id = auth.uid())
);

DROP POLICY IF EXISTS "products_select" ON products;
CREATE POLICY "products_select" ON products FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_insert" ON products;
CREATE POLICY "products_insert" ON products FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM categories
    JOIN stores ON stores.id = categories.store_id
    WHERE categories.id = products.category_id AND stores.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "products_update" ON products;
CREATE POLICY "products_update" ON products FOR UPDATE
TO authenticated USING (
  EXISTS (
    SELECT 1 FROM categories
    JOIN stores ON stores.id = categories.store_id
    WHERE categories.id = products.category_id AND stores.user_id = auth.uid()
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM categories
    JOIN stores ON stores.id = categories.store_id
    WHERE categories.id = products.category_id AND stores.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "products_delete" ON products;
CREATE POLICY "products_delete" ON products FOR DELETE
TO authenticated USING (
  EXISTS (
    SELECT 1 FROM categories
    JOIN stores ON stores.id = categories.store_id
    WHERE categories.id = products.category_id AND stores.user_id = auth.uid()
  )
);

INSERT INTO storage.buckets (id, name, public)
VALUES ('store-assets', 'store-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "store-assets public read" ON storage.objects;
CREATE POLICY "store-assets public read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'store-assets');

DROP POLICY IF EXISTS "store-assets owner write" ON storage.objects;
CREATE POLICY "store-assets owner write"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'store-assets' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "store-assets owner update" ON storage.objects;
CREATE POLICY "store-assets owner update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'store-assets' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "store-assets owner delete" ON storage.objects;
CREATE POLICY "store-assets owner delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'store-assets' AND (storage.foldername(name))[1] = auth.uid()::text);
