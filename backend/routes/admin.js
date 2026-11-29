const express = require('express');
const db = require('../database/db');
const { validBirthdate } = require('../services/birthday');
const { listCustomerOrders } = require('./orders');
const { endAdminSession, get, requireAdmin } = require('../services/adminSession');

const router = express.Router();
const activeCustomers = `NOT EXISTS (SELECT 1 FROM admin_roles WHERE user_id = users.id)
  AND NOT EXISTS (SELECT 1 FROM archived_customers WHERE user_id = users.id)`;

function change(sql, params) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) reject(error);
      else resolve(this);
    });
  });
}
router.use(requireAdmin);
router.use('/orders', require('./orders').adminOrders);
router.use('/stock', require('./orders').adminStock);
router.use('/products', require('./catalog').adminCatalog);

router.get('/overview', async (req, res) => {
  const customers = await get(`
    SELECT COUNT(*) AS total FROM users
    WHERE ${activeCustomers}`);
  res.json({ admin: req.admin, customerCount: customers.total });
});

router.get('/customers', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
  const pattern = '%' + search.replace(/[!%_]/g, '!$&') + '%';
  const where = `WHERE ${activeCustomers}
    AND (id = ? OR name LIKE ? ESCAPE '!' OR
      trim(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) LIKE ? ESCAPE '!'
      OR email LIKE ? ESCAPE '!' OR contact_number LIKE ? ESCAPE '!')`;
  const idSearch = /^#?\d+$/.test(search) ? Number(search.replace(/^#/, '')) : null;
  const params = [Number.isSafeInteger(idSearch) ? idSearch : null, pattern, pattern, pattern, pattern];
  const { total } = await get('SELECT COUNT(*) AS total FROM users ' + where, params);
  const rows = await new Promise((resolve, reject) => {
    db.all(`SELECT id, name, email, contact_number, birthdate FROM users ${where}
      ORDER BY id DESC LIMIT 20 OFFSET ?`, [...params, (page - 1) * 20],
      (error, result) => error ? reject(error) : resolve(result));
  });
  res.json({ rows, total, pageSize: 20 });
});

router.get('/customers/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.sendStatus(404);
  const customer = await get(`SELECT id, name, first_name, last_name, email, contact_number, birthdate, gender
    FROM users WHERE id = ? AND ${activeCustomers}`, [id]);
  if (!customer) return res.sendStatus(404);
  const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
  const orders = await listCustomerOrders(id, page);
  const latest = page === 1 ? orders.rows[0] : (await listCustomerOrders(id, 1)).rows[0];
  res.json({ customer, orders, latestDelivery: latest?.shipping_address ?? null });
});

router.post('/customers', express.json(), async (req, res) => {
  const clean = value => typeof value === 'string' ? value.trim() : '';
  const firstName = clean(req.body?.firstName);
  const lastName = clean(req.body?.lastName);
  const email = clean(req.body?.email).toLowerCase();
  const phone = clean(req.body?.phone);
  const birthdate = clean(req.body?.birthdate);
  if (birthdate && !validBirthdate(birthdate)) {
    return res.status(400).json({ message: 'Enter a valid birthdate that is not in the future.' });
  }
  if (!firstName || firstName.length > 80 || lastName.length > 80 ||
      email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
      (phone && (!/^\+?[\d ()-]{7,25}$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))))) {
    return res.status(400).json({ message: 'Enter a first name, a valid email, and a valid phone number if provided.' });
  }
  const name = [firstName, lastName].filter(Boolean).join(' ');
  const result = await change(`INSERT INTO users (name, first_name, last_name, email, contact_number, birthdate)
    SELECT ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = ? COLLATE NOCASE)`,
    [name, firstName, lastName || null, email, phone || null, birthdate || null, email]);
  if (!result.changes) return res.status(409).json({ message: 'This email already belongs to an account, including archived customers.' });
  res.status(201).json({ id: result.lastID, name });
});

router.delete('/customers/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.sendStatus(404);
  const result = await change(`INSERT INTO archived_customers (user_id)
    SELECT id FROM users WHERE id = ? AND ${activeCustomers}`, [id]);
  if (!result.changes) return res.sendStatus(404);
  res.sendStatus(204);
});

router.post('/logout', async (req, res) => {
  await endAdminSession(req, res);
  res.sendStatus(204);
});

module.exports = router;
