CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 2 AND 80),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 5 AND 1200),
  price DOUBLE PRECISION NOT NULL CHECK (price > 0),
  image_url TEXT,
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(ingredients) = 'array'),
  customizations JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(customizations) = 'array'),
  available SMALLINT NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  popular SMALLINT NOT NULL DEFAULT 0 CHECK (popular IN (0, 1)),
  featured SMALLINT NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS menu_items_category_name_lower_uidx
  ON menu_items(category_id, lower(name));
CREATE INDEX IF NOT EXISTS menu_items_category_idx ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS menu_items_available_idx ON menu_items(available);

CREATE TABLE IF NOT EXISTS restaurant_tables (
  id TEXT PRIMARY KEY,
  table_number INTEGER NOT NULL UNIQUE CHECK (table_number BETWEEN 1 AND 20),
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'occupied', 'has_active_order', 'needs_cleaning')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 120),
  contact TEXT NOT NULL CHECK (char_length(contact) BETWEEN 5 AND 40),
  service_type TEXT NOT NULL CHECK (service_type IN ('dine-in', 'takeaway', 'delivery')),
  table_id TEXT REFERENCES restaurant_tables(id) ON DELETE SET NULL,
  address TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected')),
  currency TEXT NOT NULL DEFAULT 'IQD' CHECK (char_length(currency) = 3),
  subtotal DOUBLE PRECISION NOT NULL CHECK (subtotal >= 0),
  total DOUBLE PRECISION NOT NULL CHECK (total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (service_type <> 'delivery' OR (address IS NOT NULL AND char_length(address) > 0)),
  CHECK ((service_type = 'dine-in' AND table_id IS NOT NULL) OR
         (service_type <> 'dine-in' AND table_id IS NULL))
);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_table_status_idx ON orders(table_id, status);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id TEXT REFERENCES menu_items(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  unit_price DOUBLE PRECISION NOT NULL CHECK (unit_price > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  customizations JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(customizations) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS restaurant_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  restaurant_name TEXT NOT NULL DEFAULT 'SNOWY',
  tagline TEXT NOT NULL DEFAULT 'A little magic, served daily.',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT,
  opening_hours JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(opening_hours) = 'object'),
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(social_links) = 'object'),
  logo_url TEXT,
  currency TEXT NOT NULL DEFAULT 'IQD' CHECK (char_length(currency) = 3),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO restaurant_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
