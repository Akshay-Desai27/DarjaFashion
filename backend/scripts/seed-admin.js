require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../database/db');
const { get, run, ready } = require('../services/adminSession');

async function seed() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password ||
      password.length < 14 || Buffer.byteLength(password) > 72) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 14 characters and at most 72 bytes.');
  }
  await ready;
  const hash = await bcrypt.hash(password, 12);
  await run('BEGIN IMMEDIATE');
  try {
    if (await get('SELECT user_id FROM admin_roles LIMIT 1')) throw new Error('An administrator already exists.');
    if (await get('SELECT id FROM users WHERE lower(email) = ?', [email])) throw new Error('Use an email that has no existing customer account.');
    await run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', ['Store Administrator', email, hash]);
    await run("INSERT INTO admin_roles (user_id, role) SELECT id, 'super_admin' FROM users WHERE email = ?", [email]);
    await run('COMMIT');
  } catch (error) {
    await run('ROLLBACK');
    throw error;
  }
}

seed().then(() => console.log('Administrator created.')).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => db.close());
