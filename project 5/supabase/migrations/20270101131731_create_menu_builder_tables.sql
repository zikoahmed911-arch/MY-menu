/*
# Create menu builder tables (single-tenant, no auth)

1. New Tables
- `stores`: one row per merchant store
  - `id` (uuid, primary key)
  - `slug` (text, unique, not null) - used for the public menu link
  - `name` (text, not null) - store name
  - `logo_url` (text, nullable)
  - `whatsapp_number` (text, not null) - full international format e.g. +201234567890
  - `description` (text, nullable)
  - `theme_color` (text, not null, default '#0d9488') - primary theme color
  - `created_at`, `updated_at` (timestamps)
- `categories`: menu sections
  - `id` (uuid, primary key)
  - `store_id` (uuid, FK -> stores, cascade delete)
  - `name` (text, not null) - category name in Arabic
  - `sort_order` (integer, default 0)
  - `created_at`
- `products`: menu items
  - `id` (uuid, primary key)
  - `category_id` (uuid, FK -> categories, cascade delete)
  - `name` (text, not null)
  - `price` (numeric, not null) - in EGP
  - `description` (text, nullable)
  - `image_url` (text, nullable)
  - `is_available` (boolean, default true)
  - `sort_order` (integer, default 0)
  - `created_at`
2. Security
- Enable RLS on all three tables.
- Single-tenant builder with no sign-in: grant full CRUD to anon + authenticated
  (intentionally public/shared data — the merchant dashboard and public menu
  both use the anon key).
- Policies: separate SELECT / INSERT / UPDATE / DELETE policies on each table.
3. Grants
- GRANT SELECT, INSERT, UPDATE, DELETE on all three tables to anon, authenticated.
4. Notes
- No auth in this app, so policies are TO anon, authenticated with USING(true),
  documented as intentional.
- Demo store seeded with explicit slug 'demo-restaurant' so the frontend can
  reference it by a stable value.
*/

CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  logo_url text,
  whatsapp_number text NOT NULL DEFAULT '',
  description text,
  theme_color text NOT NULL DEFAULT '#0d9488',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  description text,
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS categories_store_id_idx ON categories(store_id);
CREATE INDEX IF NOT EXISTS products_category_id_idx ON products(category_id);

ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON stores TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO anon, authenticated;

DROP POLICY IF EXISTS "stores_select" ON stores;
CREATE POLICY "stores_select" ON stores FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "stores_insert" ON stores;
CREATE POLICY "stores_insert" ON stores FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "stores_update" ON stores;
CREATE POLICY "stores_update" ON stores FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "stores_delete" ON stores;
CREATE POLICY "stores_delete" ON stores FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "categories_select" ON categories;
CREATE POLICY "categories_select" ON categories FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "categories_insert" ON categories;
CREATE POLICY "categories_insert" ON categories FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "categories_update" ON categories;
CREATE POLICY "categories_update" ON categories FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "categories_delete" ON categories;
CREATE POLICY "categories_delete" ON categories FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_select" ON products;
CREATE POLICY "products_select" ON products FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_insert" ON products;
CREATE POLICY "products_insert" ON products FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "products_update" ON products;
CREATE POLICY "products_update" ON products FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "products_delete" ON products;
CREATE POLICY "products_delete" ON products FOR DELETE
TO anon, authenticated USING (true);
