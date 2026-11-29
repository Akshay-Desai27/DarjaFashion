const { createHash, randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const db = require('../database/db');

const get = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (error, row) => error ? reject(error) : resolve(row));
});
const run = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, (error) => error ? reject(error) : resolve());
});
const ready = new Promise((resolve, reject) => {
  db.exec(readFileSync(path.join(__dirname, '../database/migrations/admin.sqlite.sql'), 'utf8'),
    error => error ? reject(error) : resolve());
});

const cookieName = 'darja_admin_session';
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api' };
const sessionLength = 8 * 60 * 60 * 1000;
const digest = token => createHash('sha256').update(token).digest('hex');
const requestToken = req => req.headers.cookie?.match(/(?:^|;\s*)darja_admin_session=([a-f0-9]{64})(?:;|$)/)?.[1];

async function startAdminSession(req, res, user) {
  await ready;
  const membership = await get('SELECT role FROM admin_roles WHERE user_id = ?', [user.id]);
  if (!membership) return false;

  const token = randomBytes(32).toString('hex');
  await endAdminSession(req, res);
  await run('DELETE FROM admin_sessions WHERE expires_at <= ?', [Date.now()]);
  await run('INSERT INTO admin_sessions VALUES (?, ?, ?)', [digest(token), user.id, Date.now() + sessionLength]);
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionLength });
  return true;
}

async function endAdminSession(req, res) {
  const token = requestToken(req);
  if (token) await run('DELETE FROM admin_sessions WHERE token_hash = ?', [digest(token)]);
  res.clearCookie(cookieName, cookieOptions);
}

async function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const token = requestToken(req);
  if (!token) return res.sendStatus(401);
  await ready;
  const admin = await get(`
    SELECT users.id, users.name, users.email, admin_roles.role
    FROM admin_sessions JOIN admin_roles ON admin_roles.user_id = admin_sessions.user_id
    JOIN users ON users.id = admin_roles.user_id
    WHERE token_hash = ? AND expires_at > ?`, [digest(token), Date.now()]);
  if (!admin) return res.sendStatus(401);
  req.admin = admin;
  next();
}

module.exports = { ready, get, run, startAdminSession, endAdminSession, requireAdmin };
