CREATE TABLE IF NOT EXISTS variant_stock (
  product_id TEXT NOT NULL,
  color_key TEXT NOT NULL,
  size_key TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  PRIMARY KEY (product_id, color_key, size_key)
);

CREATE VIEW IF NOT EXISTS order_variant_quantities AS
SELECT orders.id AS order_id,
       CAST(json_extract(item.value, '$.id') AS TEXT) AS product_id,
       COALESCE(json_extract(item.value, '$.stockColor'), lower(json_extract(item.value, '$.color'))) AS color_key,
       COALESCE(json_extract(item.value, '$.stockSize'), lower(json_extract(item.value, '$.size'))) AS size_key,
       SUM(json_extract(item.value, '$.quantity')) AS requested
FROM orders, json_each(orders.items) AS item
GROUP BY order_id, product_id, color_key, size_key;

CREATE TRIGGER IF NOT EXISTS deduct_stock_on_order
AFTER INSERT ON orders
BEGIN
  SELECT RAISE(ABORT, 'insufficient_variant_stock')
  WHERE EXISTS (
    SELECT 1 FROM order_variant_quantities AS variants
    LEFT JOIN variant_stock USING (product_id, color_key, size_key)
    WHERE order_id = NEW.id AND requested > COALESCE(quantity, 28)
  );

  INSERT INTO variant_stock (product_id, color_key, size_key, quantity)
  SELECT variants.product_id, variants.color_key, variants.size_key,
         COALESCE(variant_stock.quantity, 28) - variants.requested
  FROM order_variant_quantities AS variants
  LEFT JOIN variant_stock USING (product_id, color_key, size_key)
  WHERE order_id = NEW.id
  ON CONFLICT (product_id, color_key, size_key) DO UPDATE SET quantity = excluded.quantity;
END;
