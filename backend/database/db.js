const sqlite3 = require('sqlite3').verbose();
const path = require('node:path');

const db = new sqlite3.Database(process.env.DARJA_SQLITE_PATH || path.join(__dirname, 'darja.sqlite'));
db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON');
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    contact_number TEXT,
    password TEXT,
    first_name TEXT,
    last_name TEXT,
    birthdate TEXT,
    gender TEXT
  )`);
});

module.exports = db;
