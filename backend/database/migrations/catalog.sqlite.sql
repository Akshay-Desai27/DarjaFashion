CREATE TABLE IF NOT EXISTS catalog_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Adults', 'Kids', 'Celebrities')),
  base_price INTEGER NOT NULL CHECK (base_price > 0),
  sale_price INTEGER CHECK (sale_price > 0 AND sale_price < base_price),
  description TEXT NOT NULL,
  color TEXT NOT NULL,
  sizes TEXT NOT NULL,
  image_type TEXT NOT NULL,
  image BLOB NOT NULL,
  archived_at TEXT
);

CREATE TABLE IF NOT EXISTS catalog_hidden_products (
  id INTEGER PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS catalog_color_photos (
  product_id TEXT NOT NULL,
  color_key TEXT NOT NULL,
  color TEXT NOT NULL,
  image_type TEXT NOT NULL,
  image BLOB NOT NULL,
  PRIMARY KEY (product_id, color_key)
);

CREATE TABLE IF NOT EXISTS celebrity_gallery_photos (
  id TEXT PRIMARY KEY,
  caption TEXT NOT NULL,
  image_type TEXT NOT NULL,
  image BLOB NOT NULL
);

CREATE TABLE IF NOT EXISTS celebrity_hidden_photos (
  id TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS catalog_product_edits (
  product_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Adults', 'Kids', 'Celebrities')),
  base_price INTEGER NOT NULL CHECK (base_price > 0),
  sale_price INTEGER CHECK (sale_price > 0 AND sale_price < base_price),
  description TEXT NOT NULL,
  sizes TEXT NOT NULL,
  image_type TEXT,
  image BLOB,
  image_revision TEXT
);
