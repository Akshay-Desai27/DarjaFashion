const express = require('express');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const db = require('../database/db');
const { get, run } = require('../services/adminSession');

const ready = new Promise((resolve, reject) => {
  db.exec(readFileSync(path.join(__dirname, '../database/migrations/catalog.sqlite.sql'), 'utf8'),
    error => error ? reject(error) : resolve());
}).then(async () => {
  if (!await get("SELECT name FROM pragma_table_info('catalog_products') WHERE name = 'published_at'")) {
    await run("ALTER TABLE catalog_products ADD COLUMN published_at INTEGER");
  }
  const editTable = await get("SELECT sql FROM sqlite_schema WHERE name = 'catalog_product_edits'");
  const badgeColumn = "badge TEXT CHECK (badge IN ('new', 'sale', 'best-seller', 'none'))";
  if (!await get("SELECT name FROM pragma_table_info('catalog_product_edits') WHERE name = 'badge'")) {
    await run('ALTER TABLE catalog_product_edits ADD COLUMN ' + badgeColumn);
  } else if (!editTable.sql.includes("'best-seller'")) {
    await run('BEGIN IMMEDIATE');
    try {
      await run('ALTER TABLE catalog_product_edits RENAME COLUMN badge TO previous_badge');
      await run('ALTER TABLE catalog_product_edits ADD COLUMN ' + badgeColumn);
      await run('UPDATE catalog_product_edits SET badge = previous_badge');
      await run('ALTER TABLE catalog_product_edits DROP COLUMN previous_badge');
      await run('COMMIT');
    } catch (error) {
      await run('ROLLBACK');
      throw error;
    }
  }
  if (!await get("SELECT name FROM pragma_table_info('catalog_products') WHERE name = 'extra_colors'")) {
    await run("ALTER TABLE catalog_products ADD COLUMN extra_colors TEXT NOT NULL DEFAULT '[]'");
  }
});

const publicCatalog = express.Router();
const adminCatalog = express.Router();
const categories = ['Adults', 'Kids', 'Celebrities'];
const productId = /^p-[0-9a-f-]{36}$/;
const text = value => typeof value === 'string' ? value.trim() : '';
const all = (sql, params = []) => new Promise((resolve, reject) => {
  db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows));
});

function imageType(image) {
  if (image.length < 16 || image.length > 3 * 1024 * 1024) return null;
  if (image.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (image.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const colorKey = color => color.trim().toLowerCase();
const bundledProductIds = import('../../frontend/src/data/adultsProducts.js').then(({ mockProducts }) => new Set([
  ...mockProducts, ...JSON.parse(readFileSync(path.join(__dirname, '../../frontend/src/data/kidsProducts.json'), 'utf8')),
].map(product => String(product.id))));
const bundledPortraitIds = import('../../frontend/src/data/celebrities.js')
  .then(({ celebrities }) => new Set(celebrities.map(photo => String(photo.number))));
const galleryVisible = 'NOT EXISTS (SELECT 1 FROM celebrity_hidden_photos WHERE id = celebrity_gallery_photos.id)';
const numericId = /^[1-9]\d{0,8}$/;
const variantUrl = (id, color) => '/api/catalog/color-images/' + id + '/' + encodeURIComponent(colorKey(color));

function uploadedImage(data) {
  const image = typeof data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(data)
    ? Buffer.from(data, 'base64') : Buffer.alloc(0);
  return { image, mime: imageType(image) };
}

async function additionalColors(id, extraColors = '[]') {
  await ready;
  const uploaded = await all('SELECT color FROM catalog_color_photos WHERE product_id = ?', [id]);
  return [...JSON.parse(extraColors).map(entry => entry.color), ...uploaded.map(entry => entry.color)];
}

function priceInPaise(value) {
  if (typeof value !== 'string' || !/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value) * 100);
}

function productFromRow(row, colors = []) {
  const image = '/api/catalog/images/' + row.id;
  return {
    id: row.id, name: row.name, category: row.category, image,
    basePrice: row.base_price / 100, salePrice: row.sale_price === null ? null : row.sale_price / 100,
    description: row.description, variants: [{ color: row.color, image }, ...colors.map(color => ({ color, image: variantUrl(row.id, color) }))],
    sizes: JSON.parse(row.sizes), publishedAt: row.published_at,
  };
}

function productEditFromRow(row) {
  return {
    name: row.name, category: row.category, basePrice: row.base_price / 100,
    salePrice: row.sale_price === null ? null : row.sale_price / 100,
    description: row.description, sizes: JSON.parse(row.sizes), badge: row.badge,
    ...(row.image_revision && { image: '/api/catalog/edited-images/' + row.product_id + '?v=' + row.image_revision }),
  };
}

async function productEdit(id) {
  await ready;
  const row = await get(`SELECT product_id, name, category, base_price, sale_price, description, sizes, badge, image_revision
    FROM catalog_product_edits WHERE product_id = ?`, [id]);
  return row && productEditFromRow(row);
}

function celebrityPhoto(row) {
  return { number: row.id, caption: row.caption, image: '/api/catalog/celebrity-images/' + row.id };
}

publicCatalog.get('/', async (req, res) => {
  await ready;
  const rows = await all(`SELECT id, name, category, base_price, sale_price, description, color, sizes, extra_colors, published_at
    FROM catalog_products WHERE archived_at IS NULL ORDER BY rowid DESC`);
  const hidden = await all(`SELECT id FROM catalog_hidden_products
    UNION ALL SELECT id FROM catalog_products WHERE archived_at IS NOT NULL`);
  const uploaded = await all('SELECT product_id, color FROM catalog_color_photos ORDER BY rowid');
  const byProduct = Object.groupBy(uploaded, row => row.product_id);
  const colorsFor = id => (byProduct[id] ?? []).map(row => row.color);
  const products = rows.map(row => productFromRow(row, [...JSON.parse(row.extra_colors).map(entry => entry.color), ...colorsFor(row.id)]));
  const hiddenIds = hidden.map(row => row.id);
  const bundledColors = Object.fromEntries(Object.keys(byProduct).filter(id => numericId.test(id) && !hiddenIds.includes(Number(id)))
    .map(id => [id, colorsFor(id).map(color => ({ color, image: variantUrl(id, color) }))]));
  const edits = await all('SELECT product_id, name, category, base_price, sale_price, description, sizes, badge, image_revision FROM catalog_product_edits');
  const productEdits = Object.fromEntries(edits.map(row => [row.product_id, productEditFromRow(row)]));
  const gallery = await all(`SELECT id, caption FROM celebrity_gallery_photos WHERE ${galleryVisible} ORDER BY rowid DESC`);
  const hiddenCelebrityPhotos = await all('SELECT id FROM celebrity_hidden_photos');
  res.set('Cache-Control', 'no-store').json({ products, hiddenIds, bundledColors, productEdits, celebrityPhotos: gallery.map(celebrityPhoto), hiddenCelebrityPhotoIds: hiddenCelebrityPhotos.map(row => row.id) });
});

publicCatalog.get('/celebrity-images/:id', async (req, res) => {
  await ready;
  const row = await get(`SELECT image, image_type FROM celebrity_gallery_photos WHERE id = ? AND ${galleryVisible}`, [req.params.id]);
  if (!row) return res.sendStatus(404);
  res.set({ 'Content-Type': row.image_type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }).send(row.image);
});

adminCatalog.post('/celebrity-photos', express.json({ limit: '5mb' }), async (req, res) => {
  const caption = text(req.body?.caption);
  const { image, mime } = uploadedImage(req.body?.imageData);
  if (!caption || caption.length > 150 || !mime) {
    return res.status(400).json({ message: 'Enter a caption and upload a JPEG, PNG or WebP photo up to 3 MB.' });
  }
  await ready;
  const id = randomUUID();
  await run('INSERT INTO celebrity_gallery_photos (id, caption, image_type, image) VALUES (?, ?, ?, ?)', [id, caption, mime, image]);
  res.status(201).json(celebrityPhoto({ id, caption }));
});

adminCatalog.delete('/celebrity-photos/:id', async (req, res) => {
  const { id } = req.params;
  await ready;
  if (numericId.test(id)) {
    if (!(await bundledPortraitIds).has(id)) return res.sendStatus(404);
  } else if (!await get('SELECT id FROM celebrity_gallery_photos WHERE id = ?', [id])) {
    return res.sendStatus(404);
  }
  await run('INSERT OR IGNORE INTO celebrity_hidden_photos (id) VALUES (?)', [id]);
  res.sendStatus(204);
});

publicCatalog.get('/edited-images/:id', async (req, res) => {
  const { id } = req.params;
  await ready;
  if (productId.test(id)) {
    if (!await get('SELECT id FROM catalog_products WHERE id = ? AND archived_at IS NULL', [id])) return res.sendStatus(404);
  } else if (!numericId.test(id) || await get('SELECT id FROM catalog_hidden_products WHERE id = ?', [id])) {
    return res.sendStatus(404);
  }
  const row = await get('SELECT image, image_type FROM catalog_product_edits WHERE product_id = ? AND image IS NOT NULL', [id]);
  if (!row) return res.sendStatus(404);
  res.set({ 'Content-Type': row.image_type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }).send(row.image);
});

adminCatalog.put('/:id', express.json({ limit: '5mb' }), async (req, res) => {
  const { id } = req.params;
  const { category, price, salePrice, imageData, badge } = req.body ?? {};
  if (badge !== undefined && !['auto', 'new', 'sale', 'best-seller', 'none'].includes(badge)) {
    return res.status(400).json({ message: 'Choose a valid product badge.' });
  }
  const name = text(req.body?.name);
  const description = text(req.body?.description);
  const sizes = [...new Map(text(req.body?.sizes).split(',').map(size => size.trim()).filter(Boolean)
    .map(size => [size.toLowerCase(), size])).values()];
  const base = priceInPaise(price);
  const sale = salePrice === '' || salePrice == null ? null : priceInPaise(salePrice);
  if (!name || name.length > 150 || !categories.includes(category) || !base ||
      (salePrice != null && salePrice !== '' && (!sale || sale >= base)) ||
      description.length > 2000 || !sizes.length || sizes.length > 20 || sizes.some(size => size.length > 20)) {
    return res.status(400).json({ message: 'Enter a name, category, valid price and sizes. A sale price must be below the regular price.' });
  }
  const upload = imageData === undefined ? null : uploadedImage(imageData);
  if (upload && !upload.mime) return res.status(400).json({ message: 'Upload a JPEG, PNG or WebP image up to 3 MB.' });
  await ready;
  if (productId.test(id)) {
    if (!await get('SELECT id FROM catalog_products WHERE id = ? AND archived_at IS NULL', [id])) return res.sendStatus(404);
  } else if (!numericId.test(id) || !(await bundledProductIds).has(id) ||
      await get('SELECT id FROM catalog_hidden_products WHERE id = ?', [id])) {
    return res.sendStatus(404);
  }

  await run(`INSERT INTO catalog_product_edits (product_id, name, category, base_price, sale_price, description, sizes, image_type, image, image_revision, badge)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(product_id) DO UPDATE SET name = excluded.name, category = excluded.category,
      base_price = excluded.base_price, sale_price = excluded.sale_price, description = excluded.description, sizes = excluded.sizes,
      image_type = COALESCE(excluded.image_type, catalog_product_edits.image_type),
      image = COALESCE(excluded.image, catalog_product_edits.image),
      image_revision = COALESCE(excluded.image_revision, catalog_product_edits.image_revision),
      badge = CASE WHEN ? THEN excluded.badge ELSE catalog_product_edits.badge END`,
    [id, name, category, base, sale, description, JSON.stringify(sizes), upload?.mime ?? null, upload?.image ?? null, upload ? randomUUID() : null, badge === 'auto' ? null : badge ?? null, badge !== undefined]);
  res.json(await productEdit(id));
});

publicCatalog.get('/images/:id', async (req, res) => {
  if (!productId.test(req.params.id)) return res.sendStatus(404);
  await ready;
  const row = await get('SELECT image, image_type FROM catalog_products WHERE id = ? AND archived_at IS NULL', [req.params.id]);
  if (!row) return res.sendStatus(404);
  res.set({ 'Content-Type': row.image_type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }).send(row.image);
});

publicCatalog.get('/color-images/:id/:color', async (req, res) => {
  const { id, color } = req.params;
  if ((!numericId.test(id) && !productId.test(id)) || color.length > 100) return res.sendStatus(404);
  await ready;
  let product;
  if (productId.test(id)) {
    product = await get('SELECT extra_colors FROM catalog_products WHERE id = ? AND archived_at IS NULL', [id]);
    if (!product) return res.sendStatus(404);
  } else if (await get('SELECT id FROM catalog_hidden_products WHERE id = ?', [id])) {
    return res.sendStatus(404);
  }
  const row = await get('SELECT image, image_type FROM catalog_color_photos WHERE product_id = ? AND color_key = ?', [id, color]);
  const extra = product && JSON.parse(product.extra_colors).find(entry => colorKey(entry.color) === color);
  if (!row && !extra) return res.sendStatus(404);
  res.set({ 'Content-Type': row?.image_type ?? extra.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' })
    .send(row?.image ?? Buffer.from(extra.imageData, 'base64'));
});

adminCatalog.post('/', express.json({ limit: '25mb' }), async (req, res) => {
  const { category, price, salePrice, imageData, extraColors = [] } = req.body ?? {};
  const name = text(req.body?.name);
  const description = text(req.body?.description);
  const color = text(req.body?.color);
  const sizes = [...new Set(text(req.body?.sizes).split(',').map(size => size.trim()).filter(Boolean))];
  const base = priceInPaise(price);
  const sale = salePrice === '' || salePrice == null ? null : priceInPaise(salePrice);
  if (!name || name.length > 150 || !categories.includes(category) || !base ||
      (salePrice && (!sale || sale >= base)) || description.length > 2000 || !color || color.length > 40 ||
      !sizes.length || sizes.length > 20 || sizes.some(size => size.length > 20)) {
    return res.status(400).json({ message: 'Enter a name, category, valid price, color and sizes. A sale price must be below the regular price.' });
  }
  const { image, mime } = uploadedImage(imageData);
  if (!mime) return res.status(400).json({ message: 'Upload a JPEG, PNG or WebP image up to 3 MB.' });
  if (!Array.isArray(extraColors) || extraColors.length > 5) {
    return res.status(400).json({ message: 'Add up to five additional colours when creating the product.' });
  }
  const extras = [];
  const names = new Set([colorKey(color)]);
  for (const entry of extraColors) {
    const name = text(entry?.color);
    const upload = uploadedImage(entry?.imageData);
    if (!name || name.length > 40 || names.has(colorKey(name)) || !upload.mime) {
      return res.status(400).json({ message: 'Each colour needs a unique name and a JPEG, PNG or WebP photo up to 3 MB.' });
    }
    names.add(colorKey(name));
    extras.push({ color: name, mime: upload.mime, imageData: entry.imageData });
  }
  const id = 'p-' + randomUUID();
  const publishedAt = Date.now();
  await ready;
  await run(`INSERT INTO catalog_products (id, name, category, base_price, sale_price, description, color, sizes, image_type, image, extra_colors, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, name, category, base, sale, description, color, JSON.stringify(sizes), mime, image, JSON.stringify(extras), publishedAt]);
  res.status(201).json(productFromRow({ id, name, category, base_price: base, sale_price: sale, description, color, sizes: JSON.stringify(sizes), published_at: publishedAt }, extras.map(entry => entry.color)));
});

adminCatalog.post('/:id/colors', express.json({ limit: '5mb' }), async (req, res) => {
  const { id } = req.params;
  const color = text(req.body?.color);
  const { image, mime } = uploadedImage(req.body?.imageData);
  if (!color || color.length > 40 || !mime) return res.status(400).json({ message: 'Enter a colour and upload a JPEG, PNG or WebP photo up to 3 MB.' });
  await ready;
  if (productId.test(id)) {
    const product = await get('SELECT color, extra_colors FROM catalog_products WHERE id = ? AND archived_at IS NULL', [id]);
    if (!product) return res.sendStatus(404);
    if ([product.color, ...JSON.parse(product.extra_colors).map(entry => entry.color)].some(name => colorKey(name) === colorKey(color))) {
      return res.status(409).json({ message: 'This colour already has a photo on this product.' });
    }
  } else if (!numericId.test(id) || !await bundledProductIds.then(ids => ids.has(id)) ||
      await get('SELECT id FROM catalog_hidden_products WHERE id = ?', [id])) {
    return res.sendStatus(404);
  }
  await run(`INSERT INTO catalog_color_photos (product_id, color_key, color, image_type, image) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (product_id, color_key) DO UPDATE SET color = excluded.color, image_type = excluded.image_type, image = excluded.image`,
    [id, colorKey(color), color, mime, image]);
  res.sendStatus(204);
});

adminCatalog.delete('/:id', async (req, res) => {
  const { id } = req.params;
  await ready;
  if (productId.test(id)) {
    await run('UPDATE catalog_products SET archived_at = CURRENT_TIMESTAMP WHERE id = ? AND archived_at IS NULL', [id]);
  } else if (/^[1-9]\d{0,8}$/.test(id)) {
    await run('INSERT OR IGNORE INTO catalog_hidden_products (id) VALUES (?)', [id]);
  } else {
    return res.sendStatus(400);
  }
  res.sendStatus(204);
});

adminCatalog.use((error, req, res, next) => {
  if (error.status === 413) return res.status(413).json({ message: 'Upload photos up to 3 MB each.' });
  if (error.status === 400) return res.status(400).json({ message: 'The product request could not be read.' });
  next(error);
});

module.exports = { publicCatalog, adminCatalog, additionalColors, catalogReady: ready, productEdit };
