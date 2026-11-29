CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  checkout_key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  items TEXT NOT NULL,
  subtotal_paise INTEGER NOT NULL CHECK (subtotal_paise > 0),
  discount_paise INTEGER NOT NULL CHECK (discount_paise >= 0),
  shipping_paise INTEGER NOT NULL CHECK (shipping_paise >= 0),
  total_paise INTEGER NOT NULL CHECK (total_paise = subtotal_paise - discount_paise + shipping_paise),
  payment_method TEXT NOT NULL CHECK (payment_method = 'COD'),
  payment_status TEXT NOT NULL CHECK (payment_status = 'pending'),
  status TEXT NOT NULL CHECK (status = 'placed'),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (customer_id, checkout_key)
);
