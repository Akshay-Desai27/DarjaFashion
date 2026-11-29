const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../database/db');

const router = express.Router();
const { ready, get, startAdminSession } = require('../services/adminSession');
const passwordAttempts = new Map();
const { randomBytes } = require('node:crypto');
const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32);

const { validBirthdate } = require('../services/birthday');
const { sendCode, verifyCode } = require('../services/emailOtp');
const normalizeEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const validEmail = email => email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email);
const passwordHash = /^\$2[ab]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const validCode = code => typeof code === 'string' && /^\d{6}$/.test(code);

const localLoginCodeEnabled = req =>
  process.env.NODE_ENV === 'development' &&
  process.env.HOST === '127.0.0.1' &&
  process.env.DARJA_LOCAL_LOGIN_CODE === '4949' &&
  req.socket.remoteAddress === '127.0.0.1' &&
  /^(localhost:5173|127\.0\.0\.1:5174)$/.test(req.get('host')) &&
  req.get('origin') === 'http://' + req.get('host');

async function findCustomer(email) {
  await ready;
  return get(`SELECT id, name, email, first_name, last_name, contact_number FROM users
    WHERE email = ? COLLATE NOCASE AND NOT EXISTS (SELECT 1 FROM admin_roles WHERE user_id = users.id)
    AND NOT EXISTS (SELECT 1 FROM archived_customers WHERE user_id = users.id)
    ORDER BY email = ? DESC, id LIMIT 1`, [email, email]);
}

function signedIn(user) {
  const { id, name, email, first_name, last_name, contact_number } = user;
  return { token: jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '24h' }),
    user: { id, name, email, first_name, last_name, contact_number: contact_number || null } };
}

router.post('/register', async (req, res) => {
  const { first_name, last_name, contact_number, password, birthdate, gender, otp } = req.body ?? {};
  const email = normalizeEmail(req.body?.email);
  if (typeof first_name !== 'string' || !first_name.trim() || !validEmail(email) ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72 ||
      [last_name, contact_number, birthdate, gender].some(value => value != null && typeof value !== 'string')) {
    return res.status(400).json({ message: 'Enter a name, valid email and password of at least 8 characters (up to 72 bytes).' });
  }
  if (!validBirthdate(birthdate)) return res.status(400).json({ message: 'Enter a valid birthdate that is not in the future.' });
  if (!validCode(otp) || !verifyCode(email, 'signup', otp)) {
    return res.status(400).json({ message: 'The verification code is invalid or expired.' });
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const name = [first_name.trim(), last_name?.trim()].filter(Boolean).join(' ');
  const sql = `INSERT INTO users (name, email, contact_number, password, first_name, last_name, birthdate, gender)
    SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = ? COLLATE NOCASE)`;
  db.run(sql, [name, email, contact_number || null, hashedPassword, first_name.trim(), last_name || null,
    birthdate || null, gender || null, email], function (error) {
    if (error) return res.status(500).json({ message: 'Could not create the account. Request a new code and try again.' });
    if (!this.changes) return res.status(409).json({ message: 'This email already has an account. Sign in instead.' });
    res.status(201).json(signedIn({ id: this.lastID, name, email, first_name, last_name, contact_number }));
  });
});

router.post('/send-otp', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const { purpose = 'login' } = req.body ?? {};
  if (!validEmail(email) || !['login', 'signup'].includes(purpose)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (purpose === 'login') {
    await ready;
    const admin = await get(`SELECT users.id FROM users JOIN admin_roles ON user_id = users.id
      WHERE email = ? COLLATE NOCASE`, [email]);
    if (admin) return res.json({ passwordRequired: true });
  }
  if (purpose === 'login' && localLoginCodeEnabled(req)) {
    if (!await findCustomer(email)) return res.status(404).json({ message: 'No customer account for this email. Sign up first.' });
    return res.json({ localCode: true });
  }
  const result = await sendCode(email, purpose, req.ip);
  if (result === 'limited') return res.status(429).json({ message: 'Please wait before requesting another code.' });
  if (result === 'unavailable') return res.status(503).json({
    message: purpose === 'signup'
      ? 'Sign-up requires email verification. We couldn’t send a code right now.'
      : 'We couldn’t send a sign-in code. Please try again later.',
  });
  res.json({ message: 'Verification code sent.' });
});

router.post('/verify-otp', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const otp = req.body?.otp;
  const localCode = otp === '4949' && localLoginCodeEnabled(req);
  if (!validEmail(email) || (!localCode && (!validCode(otp) || !verifyCode(email, 'login', otp)))) {
    return res.status(400).json({ message: 'The verification code is invalid or expired.' });
  }
  const user = await findCustomer(email);
  if (!user) return res.status(404).json({ message: 'No customer account for this email. Sign up first.' });
  res.json(signedIn(user));
});

async function requireCustomer(req, res, next) {
  res.set('Cache-Control', 'no-store');
  let claims;
  try {
    claims = jwt.verify(req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1], JWT_SECRET);
  } catch {
    return res.sendStatus(401);
  }
  await ready;
  const customer = await get(`SELECT id, email, contact_number FROM users WHERE id = ? AND email = ?
    AND NOT EXISTS (SELECT 1 FROM admin_roles WHERE user_id = users.id)
    AND NOT EXISTS (SELECT 1 FROM archived_customers WHERE user_id = users.id)`, [claims.id, claims.email]);
  if (!customer) return res.sendStatus(401);
  req.customer = customer;
  next();
}

router.get('/profile', requireCustomer, (req, res) => {
  res.json({ contact_number: req.customer.contact_number });
});

router.use('/orders', requireCustomer, require('./orders').customerOrders);

// Login User
router.post('/login', async (req, res) => {
  if (!req.is('application/json')) return res.sendStatus(415);
  const { email, password } = req.body ?? {};
  const now = Date.now();
  for (const [ip, entry] of passwordAttempts) {
    if (entry.expires <= now) passwordAttempts.delete(ip);
  }
  const attempts = passwordAttempts.get(req.ip) ?? { count: 0, expires: now + 15 * 60 * 1000 };
  if (attempts.count >= 15) return res.status(429).json({ message: 'Try signing in again in 15 minutes.' });
  attempts.count++;
  passwordAttempts.set(req.ip, attempts);

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  await ready;
  const normalizedEmail = normalizeEmail(email);
  const user = await get(`SELECT users.* FROM users JOIN admin_roles ON user_id = users.id
    WHERE email = ? COLLATE NOCASE ORDER BY email = ? DESC, id LIMIT 1`, [normalizedEmail, normalizedEmail]);
  if (!passwordHash.test(user?.password ?? '') || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  if (!await startAdminSession(req, res, user)) return res.sendStatus(403);
  res.json({ destination: '/admin/dashboard' });
});

module.exports = router;
