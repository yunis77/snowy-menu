PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 100),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (length(name) BETWEEN 2 AND 80),
  slug TEXT NOT NULL UNIQUE CHECK (slug GLOB '[a-z0-9]*' AND slug NOT GLOB '*[^a-z0-9-]*'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 120),
  description TEXT NOT NULL CHECK (length(description) BETWEEN 5 AND 1200),
  price REAL NOT NULL CHECK (price > 0),
  image_url TEXT,
  ingredients TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(ingredients) AND json_type(ingredients) = 'array'),
  customizations TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(customizations) AND json_type(customizations) = 'array'),
  available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  popular INTEGER NOT NULL DEFAULT 0 CHECK (popular IN (0, 1)),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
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
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL CHECK (length(customer_name) BETWEEN 2 AND 120),
  contact TEXT NOT NULL CHECK (length(contact) BETWEEN 5 AND 40),
  service_type TEXT NOT NULL CHECK (service_type IN ('dine-in', 'takeaway', 'delivery')),
  table_id TEXT REFERENCES restaurant_tables(id) ON DELETE SET NULL,
  address TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected')),
  currency TEXT NOT NULL DEFAULT 'IQD' CHECK (length(currency) = 3),
  subtotal REAL NOT NULL CHECK (subtotal >= 0),
  total REAL NOT NULL CHECK (total >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (service_type <> 'delivery' OR (address IS NOT NULL AND length(address) > 0)),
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
  unit_price REAL NOT NULL CHECK (unit_price > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  customizations TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(customizations) AND json_type(customizations) = 'object'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS restaurant_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  restaurant_name TEXT NOT NULL DEFAULT 'SNOWY',
  tagline TEXT NOT NULL DEFAULT 'A little magic, served daily.',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT,
  opening_hours TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(opening_hours) AND json_type(opening_hours) = 'object'),
  social_links TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(social_links) AND json_type(social_links) = 'object'),
  logo_url TEXT,
  currency TEXT NOT NULL DEFAULT 'IQD' CHECK (length(currency) = 3),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER IF NOT EXISTS admin_users_touch_updated_at
AFTER UPDATE ON admin_users
FOR EACH ROW BEGIN
  UPDATE admin_users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS categories_touch_updated_at
AFTER UPDATE ON categories
FOR EACH ROW BEGIN
  UPDATE categories SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS menu_items_touch_updated_at
AFTER UPDATE ON menu_items
FOR EACH ROW BEGIN
  UPDATE menu_items SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS orders_touch_updated_at
AFTER UPDATE ON orders
FOR EACH ROW BEGIN
  UPDATE orders SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS restaurant_tables_touch_updated_at
AFTER UPDATE ON restaurant_tables
FOR EACH ROW BEGIN
  UPDATE restaurant_tables SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS restaurant_settings_touch_updated_at
AFTER UPDATE ON restaurant_settings
FOR EACH ROW BEGIN
  UPDATE restaurant_settings SET updated_at = CURRENT_TIMESTAMP WHERE id = 1;
END;

INSERT INTO restaurant_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
