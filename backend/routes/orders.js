const express = require('express');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const db = require('../database/db');
const { get, run } = require('../services/adminSession');
const { gateway, testKey, validSignature, validWebhook } = require('../services/razorpayTest');

const exec = sql => new Promise((resolve, reject) => {
  db.exec(sql, error => error ? reject(error) : resolve());
});
const migration = name => readFileSync(path.join(__dirname, '../database/migrations', name), 'utf8');
const ready = (async () => {
  await exec(migration('orders.sqlite.sql'));
  const column = await get("SELECT name FROM pragma_table_info('orders') WHERE name = 'gateway_payment_id'");
  if (!column) {
    try {
      await exec(migration('orders-razorpay.sqlite.sql'));
    } catch (error) {
      await exec('ROLLBACK').catch(() => {});
      throw error;
    }
  }
  if (!await get("SELECT name FROM pragma_table_info('orders') WHERE name = 'gateway_method'")) {
    await exec('ALTER TABLE orders ADD COLUMN gateway_method TEXT');
  }
  await exec(`CREATE TABLE IF NOT EXISTS razorpay_test_checkouts (
    customer_id INTEGER NOT NULL REFERENCES users(id),
    checkout_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    gateway_order_id TEXT UNIQUE,
    snapshot TEXT NOT NULL,
    PRIMARY KEY (customer_id, checkout_key)
  )`);
  await exec(`CREATE TABLE IF NOT EXISTS checkout_progress (
    customer_id INTEGER PRIMARY KEY REFERENCES users(id),
    checkout_key TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    phone TEXT NOT NULL,
    items TEXT NOT NULL,
    subtotal_paise INTEGER NOT NULL,
    started_at TEXT NOT NULL
  )`);

  await exec(`CREATE TABLE IF NOT EXISTS order_tracking (
    order_id INTEGER PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('placed', 'preparing', 'shipped', 'delivered', 'cancelled')),
    courier TEXT NOT NULL,
    tracking_number TEXT NOT NULL,
    tracking_url TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`);

  await exec(migration('stock.sqlite.sql'));
})();
const bundledPath = '../../frontend/src/data/';
const bundled = Promise.all([
  import(bundledPath + 'adultsProducts.js'),
  import(bundledPath + 'productColors.js'),
]).then(([{ mockProducts }, { getProductColors }]) => {
  const kids = JSON.parse(readFileSync(path.join(__dirname, bundledPath, 'kidsProducts.json'), 'utf8'));
  return new Map([...mockProducts, ...kids].map(product => [String(product.id), {
    ...product, colors: getProductColors(product).map(color => color.name),
  }]));
});

const customerOrders = express.Router();
const adminOrders = express.Router();
const usualSizes = ['XS-36', 'S-38', 'M-40', 'L-42', 'XL-44', '2XL-44'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const clean = value => typeof value === 'string' ? value.trim() : '';
const all = (sql, params) => new Promise((resolve, reject) => {
  db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows));
});

function addressFrom(input) {
  const address = {};
  for (const [key, limit] of Object.entries({ fullName: 120, phone: 20, street: 350, city: 100, state: 100, pincode: 6 })) {
    address[key] = clean(input?.[key]);
    if (!address[key] || address[key].length > limit) return null;
  }
  if (!/^\+?[\d ()-]+$/.test(address.phone) || address.phone.replace(/\D/g, '').length < 10 ||
      !/^[1-9]\d{5}$/.test(address.pincode)) return null;
  return address;
}

async function checkoutProduct(id, source) {
  const { additionalColors, catalogReady, productEdit } = require('./catalog');
  await catalogReady;
  let product;
  if (source.has(id)) {
    if (await get('SELECT id FROM catalog_hidden_products WHERE id = ?', [id])) return null;
    const bundledProduct = source.get(id);
    product = { ...bundledProduct, colors: [...bundledProduct.colors, ...await additionalColors(id)],
      sizes: usualSizes, unitPaise: Math.round(Number(bundledProduct.salePrice || bundledProduct.basePrice) * 100) };
  } else {
    if (!id.startsWith('p-') || !uuid.test(id.slice(2))) return null;
    const row = await get(`SELECT name, category, color, sizes, extra_color_names, COALESCE(sale_price, base_price) AS unitPaise
      FROM catalog_products WHERE id = ? AND archived_at IS NULL`, [id]);
    if (!row) return null;
    product = { ...row, image: '/api/catalog/images/' + id,
      colors: [row.color, ...await additionalColors(id, row.extra_color_names)], sizes: JSON.parse(row.sizes) };
  }
  const edit = await productEdit(id);
  return edit ? { ...product, ...edit, unitPaise: Math.round((edit.salePrice ?? edit.basePrice) * 100) } : product;
}

const initialStock = 28;
const stockKey = value => value.trim().toLowerCase();
const outOfStock = error => error?.message.includes('insufficient_variant_stock');
const stockMessage = 'A selected colour and size is out of stock or has fewer units than your cart. Review your cart and try again.';
const publicStock = express.Router();
const adminStock = express.Router();

async function stockSnapshot(id) {
  await ready;
  const product = await checkoutProduct(id, await bundled);
  if (!product) return null;
  const colors = [...new Map(product.colors.map(color => [stockKey(color), color])).values()];
  const entries = await all('SELECT color_key, size_key, quantity FROM variant_stock WHERE product_id = ?', [id]);
  const saved = new Map(entries.map(row => [JSON.stringify([row.color_key, row.size_key]), row.quantity]));
  return {
    colors, sizes: product.sizes,
    quantities: Object.fromEntries(colors.map(color => [color, Object.fromEntries(product.sizes.map(size => [
      size, saved.get(JSON.stringify([stockKey(color), stockKey(size)])) ?? initialStock,
    ]))])),
  };
}

publicStock.get('/:id', async (req, res) => {
  const stock = await stockSnapshot(req.params.id);
  if (!stock) return res.sendStatus(404);
  res.set('Cache-Control', 'no-store').json(stock);
});

adminStock.get('/alerts', async (req, res) => {
  await ready;
  const entries = await all(`SELECT product_id, color_key, size_key, quantity
    FROM variant_stock WHERE quantity < 2 ORDER BY quantity, product_id, color_key, size_key`, []);
  const source = await bundled;
  const sourceIds = [...new Set(entries.map(entry => entry.product_id))];
  const products = new Map(await Promise.all(sourceIds.map(async id => [id, await checkoutProduct(id, source)])));
  const alerts = entries.flatMap(entry => {
    const product = products.get(entry.product_id);
    const color = product?.colors.find(value => stockKey(value) === entry.color_key);
    const size = product?.sizes.find(value => stockKey(value) === entry.size_key);
    return color && size ? [{
      productId: entry.product_id, name: product.name, color, size, quantity: entry.quantity,
    }] : [];
  });
  res.json({ alerts });
});

adminStock.put('/:id', express.json(), async (req, res) => {
  const id = req.params.id;
  await ready;
  const product = await checkoutProduct(id, await bundled);
  if (!product) return res.sendStatus(404);
  const { color, size, quantity, expectedQuantity } = req.body ?? {};
  if (!product.colors.includes(color) || !product.sizes.includes(size) ||
      !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 999999 ||
      !Number.isSafeInteger(expectedQuantity) || expectedQuantity < 0) {
    return res.status(400).json({ message: 'Choose an existing colour and size, and enter a whole number of 0 or more.' });
  }

  const key = [id, stockKey(color), stockKey(size)];
  const affected = await new Promise((resolve, reject) => {
    db.run(`INSERT INTO variant_stock (product_id, color_key, size_key, quantity)
      SELECT ?, ?, ?, ? WHERE COALESCE((SELECT quantity FROM variant_stock
        WHERE product_id = ? AND color_key = ? AND size_key = ?), ?) = ?
      ON CONFLICT (product_id, color_key, size_key) DO UPDATE SET quantity = excluded.quantity`,
      [...key, quantity, ...key, initialStock, expectedQuantity], function (error) {
        if (error) reject(error);
        else resolve(this.changes);
      });
  });
  if (!affected) return res.status(409).json({ message: 'Stock changed since you opened this grid. Refresh and try again.' });
  res.json({ color, size, quantity });
});

async function hasEnoughStock(lines) {
  const shortage = await get(`SELECT 1 FROM (
    SELECT json_extract(value, '$.id') AS product_id, json_extract(value, '$.stockColor') AS color_key,
      json_extract(value, '$.stockSize') AS size_key, SUM(json_extract(value, '$.quantity')) AS requested
    FROM json_each(?) GROUP BY product_id, color_key, size_key
  ) LEFT JOIN variant_stock USING (product_id, color_key, size_key)
  WHERE requested > COALESCE(quantity, ?) LIMIT 1`, [JSON.stringify(lines), initialStock]);
  return !shortage;
}

async function receipt(res, order, status) {
  const saved = await get(`SELECT id, items, subtotal_paise, discount_paise, shipping_paise, total_paise,
    payment_method, payment_status, shipping_address, created_at FROM orders WHERE id = ?`, [order.id]);
  return res.status(status).json({
    id: saved.id,
    items: JSON.parse(saved.items),
    subtotalPaise: saved.subtotal_paise,
    discountPaise: saved.discount_paise,
    shippingPaise: saved.shipping_paise,
    totalPaise: saved.total_paise,
    paymentMethod: saved.payment_method,
    paymentStatus: saved.payment_status,
    delivery: JSON.parse(saved.shipping_address),
    placedAt: saved.created_at,
  });
}

customerOrders.post('/progress', async (req, res) => {
  const { checkoutKey, items } = req.body ?? {};
  const address = addressFrom(req.body?.address);
  if (!address || typeof checkoutKey !== 'string' || !uuid.test(checkoutKey) ||
      !Array.isArray(items) || !items.length || items.length > 100) {
    return res.status(400).json({ message: 'Check the address, phone number and cart before continuing.' });
  }

  await ready;
  const source = await bundled;
  const lines = [];
  for (const item of items) {
    const id = clean(item?.id), size = clean(item?.size), color = clean(item?.color), quantity = item?.quantity;
    const product = await checkoutProduct(id, source);
    if (!product?.sizes.includes(size) || !product.colors.includes(color) ||
        !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      return res.status(409).json({ message: 'A cart item is unavailable. Review your cart before continuing.' });
    }
    lines.push({ id, name: product.name, category: product.category, size, color, quantity, unitPaise: product.unitPaise,
      stockColor: stockKey(color), stockSize: stockKey(size) });
  }

  if (!await hasEnoughStock(lines)) return res.status(409).json({ message: stockMessage });
  const subtotal = lines.reduce((total, item) => total + item.unitPaise * item.quantity, 0);
  await run(`INSERT INTO checkout_progress (customer_id, checkout_key, customer_name, customer_email, phone, items, subtotal_paise, started_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ON CONFLICT(customer_id) DO UPDATE SET checkout_key = excluded.checkout_key, customer_name = excluded.customer_name,
      customer_email = excluded.customer_email, phone = excluded.phone, items = excluded.items,
      subtotal_paise = excluded.subtotal_paise, started_at = excluded.started_at`,
    [req.customer.id, checkoutKey, address.fullName, req.customer.email, address.phone, JSON.stringify(lines), subtotal]);
  res.sendStatus(204);
});

customerOrders.get('/payment-options', (req, res) => res.json({ razorpayTest: Boolean(testKey()) }));

const creatingGatewayOrder = new Map();

async function startTestCheckout(customer, checkoutKey, requestHash, snapshot) {
  await run(`INSERT INTO razorpay_test_checkouts (customer_id, checkout_key, request_hash, snapshot)
    SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM orders WHERE customer_id = ? AND checkout_key = ?)
    ON CONFLICT(customer_id, checkout_key) DO NOTHING`,
    [customer.id, checkoutKey, requestHash, JSON.stringify(snapshot), customer.id, checkoutKey]);
  const pending = await findTestCheckout(customer.id, checkoutKey);
  if (pending?.request_hash !== requestHash) return null;
  if (pending.gateway_order_id) return pending.gateway_order_id;

  const key = customer.id + ':' + checkoutKey;
  if (!creatingGatewayOrder.has(key)) {
    const task = (async () => {
      const latest = await findTestCheckout(customer.id, checkoutKey);
      if (latest.gateway_order_id) return latest.gateway_order_id;
      const result = await gateway('orders', { amount: snapshot.total, currency: 'INR', receipt: checkoutKey });
      if (!/^order_[A-Za-z0-9]+$/.test(result.id ?? '') || result.amount !== snapshot.total || result.currency !== 'INR') {
        throw new Error('Invalid gateway order');
      }
      await run(`UPDATE razorpay_test_checkouts SET gateway_order_id = ?
        WHERE customer_id = ? AND checkout_key = ? AND gateway_order_id IS NULL`, [result.id, customer.id, checkoutKey]);
      return (await findTestCheckout(customer.id, checkoutKey)).gateway_order_id;
    })().finally(() => creatingGatewayOrder.delete(key));
    creatingGatewayOrder.set(key, task);
  }
  return creatingGatewayOrder.get(key);
}

function findTestCheckout(customerId, key) {
  return get('SELECT * FROM razorpay_test_checkouts WHERE customer_id = ? AND checkout_key = ?', [customerId, key]);
}

customerOrders.post('/', async (req, res) => {
  const { checkoutKey, items, expectedTotalPaise, paymentMethod } = req.body ?? {};
  const address = addressFrom(req.body?.address);
  if (!address || typeof checkoutKey !== 'string' || !uuid.test(checkoutKey) ||
      !Array.isArray(items) || !items.length || items.length > 100 ||
      !Number.isSafeInteger(expectedTotalPaise) || !['COD', 'RAZORPAY_TEST'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'Check the delivery address, phone number and cart before placing the order.' });
  }

  const requested = items.map(item => ({
    id: clean(item?.id), size: clean(item?.size), color: clean(item?.color), quantity: item?.quantity,
  }));
  if (requested.some(item => !item.id || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999)) {
    return res.status(400).json({ message: 'Check the quantities in your cart.' });
  }

  await ready;
  const customer = req.customer;
  const requestHash = createHash('sha256').update(JSON.stringify({ address, requested, expectedTotalPaise, ...(paymentMethod !== 'COD' && { paymentMethod }) })).digest('hex');
  const findOrder = () => get('SELECT id, total_paise, request_hash FROM orders WHERE customer_id = ? AND checkout_key = ?', [customer.id, checkoutKey]);
  const existing = await findOrder();
  if (existing) {
    if (existing.request_hash === requestHash) return receipt(res, existing, 200);
    return res.status(409).json({ message: 'This checkout has already been used. Start a new checkout from your cart.' });
  }
  if (paymentMethod === 'RAZORPAY_TEST' && !testKey()) {
    return res.status(503).json({ message: 'Razorpay Test Mode is not configured.' });
  }
  const pending = await findTestCheckout(customer.id, checkoutKey);
  if (pending && pending.request_hash !== requestHash) {
    return res.status(409).json({ message: 'Start a new checkout to change the order or payment method.' });
  }
  if (pending?.gateway_order_id) {
    return res.json({ key: testKey(), orderId: pending.gateway_order_id, totalPaise: JSON.parse(pending.snapshot).total });
  }

  const source = await bundled;
  const lines = [];
  for (const item of requested) {
    const product = await checkoutProduct(item.id, source);
    if (!product || !product.sizes.includes(item.size) || !product.colors.includes(item.color)) {
      return res.status(409).json({ message: 'A product or option in the cart is unavailable. Review your cart before checking out.' });
    }
    lines.push({ ...item, stockColor: stockKey(item.color), stockSize: stockKey(item.size), name: product.name, category: product.category, image: product.image,
      unitPaise: product.unitPaise, linePaise: product.unitPaise * item.quantity });
  }

  const subtotal = lines.reduce((total, item) => total + item.linePaise, 0);
  const shipping = address.state.toLowerCase() === 'maharashtra' ? 6900 : 7900;
  const total = subtotal + shipping;
  if (total !== expectedTotalPaise) {
    return res.status(409).json({ message: 'The order total changed. Review your cart and try again.', totalPaise: total });
  }

  if (paymentMethod === 'RAZORPAY_TEST') {
    if (!await hasEnoughStock(lines)) return res.status(409).json({ message: stockMessage });
    try {
      const orderId = await startTestCheckout(customer, checkoutKey, requestHash, { address, lines, subtotal, shipping, total });
      if (!orderId) return res.status(409).json({ message: 'Start a new checkout to change the order or payment method.' });
      return res.json({ key: testKey(), orderId, totalPaise: total });
    } catch {
      return res.status(502).json({ message: 'Could not start Razorpay Test Mode. Check the test credentials and try again.' });
    }
  }

  try {
    await run(`INSERT INTO orders (customer_id, checkout_key, request_hash, customer_name, customer_email, shipping_address,
      items, subtotal_paise, discount_paise, shipping_paise, total_paise, payment_method, payment_status, status)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COD', 'pending', 'placed'
      WHERE NOT EXISTS (SELECT 1 FROM razorpay_test_checkouts WHERE customer_id = ? AND checkout_key = ?)
      ON CONFLICT(customer_id, checkout_key) DO NOTHING`, [customer.id, checkoutKey, requestHash, address.fullName,
      customer.email, JSON.stringify(address), JSON.stringify(lines), subtotal, 0, shipping, total, customer.id, checkoutKey]);
  } catch (error) {
    if (outOfStock(error)) return res.status(409).json({ message: stockMessage });
    throw error;
  }
  const saved = await findOrder();
  if (saved?.request_hash !== requestHash) return res.status(409).json({ message: 'This checkout has already been used.' });
  return receipt(res, saved, 201);
});

customerOrders.post('/verify-razorpay', async (req, res) => {
  const { checkoutKey, razorpay_payment_id: paymentId, razorpay_order_id: orderId, razorpay_signature: signature } = req.body ?? {};
  if (!testKey() || !uuid.test(checkoutKey ?? '')) return res.sendStatus(400);
  await ready;
  const customer = req.customer;
  const pending = await findTestCheckout(customer.id, checkoutKey);
  if (!pending?.gateway_order_id) return res.sendStatus(404);
  const hasCallback = paymentId != null || orderId != null || signature != null;
  if (hasCallback && (orderId !== pending.gateway_order_id || !/^pay_[A-Za-z0-9]+$/.test(paymentId ?? '') ||
      !validSignature(pending.gateway_order_id, paymentId, signature))) {
    return res.status(400).json({ message: 'The Razorpay signature could not be verified.' });
  }
  const existing = await get('SELECT id, total_paise, payment_method FROM orders WHERE customer_id = ? AND checkout_key = ?', [customer.id, checkoutKey]);
  if (existing?.payment_method === 'RAZORPAY_TEST') return receipt(res, existing, 200);
  let payments;
  try {
    payments = hasCallback ? [await gateway('payments/' + paymentId)] :
      (await gateway('orders/' + pending.gateway_order_id + '/payments')).items;
  } catch {
    return res.status(502).json({ message: 'Could not check the test payment. Retry verification before paying again.' });
  }
  const payment = payments?.find(entry => isCapturedPayment(entry, pending));
  if (!payment) return res.status(202).json({ pending: true });
  let saved;
  try {
    saved = await finalizeTestOrder(pending, payment, customer.email);
  } catch (error) {
    if (outOfStock(error)) return res.status(409).json({ message: 'The test payment was captured, but stock changed before confirmation. Do not pay again. Contact Darja support.' });
    throw error;
  }
  if (!saved) return res.status(409).json({ message: 'This checkout was already used for another payment method.' });
  return receipt(res, saved, 201);
});

function isCapturedPayment(payment, pending) {
  return payment?.order_id === pending.gateway_order_id && payment.status === 'captured' &&
    payment.currency === 'INR' && payment.amount === JSON.parse(pending.snapshot).total &&
    /^pay_[A-Za-z0-9]+$/.test(payment.id ?? '');
}

async function finalizeTestOrder(pending, payment, email) {
  const { address, lines, subtotal, shipping, total } = JSON.parse(pending.snapshot);
  const method = typeof payment.method === 'string' && /^[a-z0-9_]{1,24}$/.test(payment.method) ? payment.method : null;
  await run(`INSERT INTO orders (customer_id, checkout_key, request_hash, customer_name, customer_email, shipping_address,
    items, subtotal_paise, discount_paise, shipping_paise, total_paise, payment_method, payment_status, status, gateway_payment_id, gateway_method)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'RAZORPAY_TEST', 'paid', 'placed', ?, ?)
    ON CONFLICT(customer_id, checkout_key) DO NOTHING`, [pending.customer_id, pending.checkout_key, pending.request_hash,
    address.fullName, email, JSON.stringify(address), JSON.stringify(lines), subtotal, shipping, total, payment.id, method]);
  return get(`SELECT id, total_paise FROM orders WHERE customer_id = ? AND checkout_key = ? AND payment_method = 'RAZORPAY_TEST'`,
    [pending.customer_id, pending.checkout_key]);
}

const razorpayWebhook = express.Router();
razorpayWebhook.post('/', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!testKey() || !process.env.RAZORPAY_TEST_WEBHOOK_SECRET) return res.sendStatus(503);
  if (!validWebhook(req.body, req.get('x-razorpay-signature'))) return res.sendStatus(401);
  let event;
  try {
    event = JSON.parse(req.body.toString('utf8'));
  } catch {
    return res.sendStatus(400);
  }
  if (event?.event !== 'payment.captured') return res.sendStatus(204);
  const entity = event.payload?.payment?.entity;
  if (!/^order_[A-Za-z0-9]+$/.test(entity?.order_id ?? '') || !/^pay_[A-Za-z0-9]+$/.test(entity?.id ?? '')) {
    return res.sendStatus(400);
  }
  await ready;
  const pending = await get(`SELECT razorpay_test_checkouts.*, users.email FROM razorpay_test_checkouts
    JOIN users ON users.id = customer_id WHERE gateway_order_id = ?`, [entity.order_id]);
  if (!pending) return res.sendStatus(204);
  if (await get('SELECT id FROM orders WHERE customer_id = ? AND checkout_key = ?', [pending.customer_id, pending.checkout_key])) {
    return res.sendStatus(204);
  }
  let payment;
  try {
    payment = await gateway('payments/' + entity.id);
  } catch {
    return res.sendStatus(502);
  }
  if (!isCapturedPayment(payment, pending)) return res.sendStatus(409);
  try {
    await finalizeTestOrder(pending, payment, pending.email);
  } catch (error) {
    if (outOfStock(error)) return res.sendStatus(409);
    throw error;
  }
  res.sendStatus(204);
});

const trackingColumns = `COALESCE(tracking.status, orders.status) AS status,
  tracking.courier, tracking.tracking_number, tracking.tracking_url, tracking.updated_at`;
const trackingJoin = 'LEFT JOIN order_tracking AS tracking ON tracking.order_id = orders.id';

async function listCustomerOrders(customerId, page, active = false) {
  await ready;
  const scope = `FROM orders ${trackingJoin} WHERE orders.customer_id = ?
    ${active ? "AND COALESCE(tracking.status, orders.status) NOT IN ('delivered', 'cancelled')" : ''}`;
  const rows = await all(`SELECT orders.id, orders.items, orders.shipping_address, orders.total_paise, orders.payment_method,
    orders.payment_status, orders.created_at, ${trackingColumns} ${scope}
    ORDER BY orders.id DESC LIMIT 10 OFFSET ?`, [customerId, (page - 1) * 10]);
  const { total } = await get('SELECT COUNT(*) AS total ' + scope, [customerId]);
  return { rows: rows.map(row => ({
    ...row, items: JSON.parse(row.items), shipping_address: JSON.parse(row.shipping_address),
  })), total, pageSize: 10 };
}

customerOrders.get('/', async (req, res) => {
  const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
  const result = await listCustomerOrders(req.customer.id, page, req.query.view === 'current');
  res.json(result);
});

adminOrders.put('/:id/tracking', express.json(), async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body ?? {};
  const courier = clean(req.body?.courier);
  const number = clean(req.body?.trackingNumber);
  const url = clean(req.body?.trackingUrl);
  if (!Number.isSafeInteger(id) || id <= 0) return res.sendStatus(404);
  let allowedUrl = !url;
  if (url && url.length <= 500) {
    try {
      const parsed = new URL(url);
      allowedUrl = parsed.protocol === 'https:' && !parsed.username && !parsed.password;
    } catch { /* Reject malformed tracking URLs. */ }
  }
  if (!['placed', 'preparing', 'shipped', 'delivered', 'cancelled'].includes(status) ||
      courier.length > 100 || number.length > 100 || !allowedUrl) {
    return res.status(400).json({ message: 'Choose a status and enter a valid HTTPS tracking link if provided.' });
  }
  await ready;
  if (!await get('SELECT id FROM orders WHERE id = ?', [id])) return res.sendStatus(404);
  await run(`INSERT INTO order_tracking (order_id, status, courier, tracking_number, tracking_url)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(order_id) DO UPDATE SET
    status = excluded.status, courier = excluded.courier, tracking_number = excluded.tracking_number,
    tracking_url = excluded.tracking_url, updated_at = excluded.updated_at`, [id, status, courier, number, url]);
  res.sendStatus(204);
});

adminOrders.get('/updates', async (req, res) => {
  await ready;
  const { latest } = await get('SELECT COALESCE(MAX(id), 0) AS latest FROM orders');
  const after = Number(req.query.after);
  const rows = Number.isSafeInteger(after) && after >= 0
    ? await all('SELECT id FROM orders WHERE id > ? ORDER BY id DESC LIMIT 1', [after])
    : [];
  const { total } = rows.length ? await get('SELECT COUNT(*) AS total FROM orders WHERE id > ? AND id <= ?', [after, latest]) : { total: 0 };
  res.json({ latest, count: total, orderId: rows[0]?.id });
});

adminOrders.get('/', async (req, res) => {
  await ready;
  const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
  const rows = await all(`SELECT id, customer_name, customer_email, total_paise, payment_method, payment_status,
    created_at, gateway_method, items, ${trackingColumns} FROM orders ${trackingJoin} ORDER BY orders.id DESC LIMIT 20 OFFSET ?`, [(page - 1) * 20]);
  const { total } = await get('SELECT COUNT(*) AS total FROM orders');
  res.json({ rows: rows.map(({ items, ...row }) => {
    const lines = JSON.parse(items);
    return {
      ...row,
      quantity: lines.reduce((sum, item) => sum + item.quantity, 0),
      items: lines.map(({ name, color, category, quantity }) => ({ name, color, category, quantity })),
    };
  }), total });
});

adminOrders.get('/abandoned', async (req, res) => {
  await ready;
  const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
  const incomplete = `FROM checkout_progress AS progress WHERE NOT EXISTS (
    SELECT 1 FROM orders WHERE orders.customer_id = progress.customer_id AND orders.checkout_key = progress.checkout_key
  )`;
  const rows = await all(`SELECT customer_id, customer_name, customer_email, phone, items, subtotal_paise, started_at
    ${incomplete} ORDER BY started_at DESC, customer_id DESC LIMIT 20 OFFSET ?`, [(page - 1) * 20]);
  const { total } = await get('SELECT COUNT(*) AS total ' + incomplete);
  res.json({ rows: rows.map(row => ({ ...row, items: JSON.parse(row.items) })), total });
});

adminOrders.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.sendStatus(404);
  await ready;
  const row = await get(`SELECT id, customer_name, customer_email, shipping_address, items, subtotal_paise,
    discount_paise, shipping_paise, total_paise, payment_method, payment_status, gateway_payment_id, gateway_method, created_at,
    ${trackingColumns} FROM orders ${trackingJoin} WHERE orders.id = ?`, [id]);
  if (!row) return res.sendStatus(404);
  res.json({ ...row, shipping_address: JSON.parse(row.shipping_address), items: JSON.parse(row.items) });
});

module.exports = { customerOrders, adminOrders, razorpayWebhook, publicStock, adminStock, listCustomerOrders };
