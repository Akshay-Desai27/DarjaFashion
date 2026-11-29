const { createHmac, randomBytes, randomInt, timingSafeEqual } = require('node:crypto');
const nodemailer = require('nodemailer');

const minute = 60_000;
const codes = new Map();
const requests = new Map();
const secret = randomBytes(32);
let transport;

function hash(key, code) {
  return createHmac('sha256', secret).update(key + ':' + code).digest();
}

function emailDeliveryConfigured() {
  const { SMTP_HOST, SMTP_FROM, SMTP_USER, SMTP_PASSWORD, SMTP_PORT } = process.env;
  const port = Number(SMTP_PORT || 587);
  return Boolean(SMTP_HOST && SMTP_FROM && Boolean(SMTP_USER) === Boolean(SMTP_PASSWORD) &&
    Number.isInteger(port) && port > 0 && port <= 65535);
}

async function sendCode(email, purpose, ip) {
  const now = Date.now();
  for (const [key, value] of codes) if (value.expires <= now) codes.delete(key);
  for (const [key, value] of requests) if (value.expires <= now) requests.delete(key);

  const key = purpose + ':' + email;
  const address = 'email:' + key;
  const client = 'ip:' + ip;
  const byEmail = requests.get(address) ?? { count: 0, expires: now + 15 * minute, last: -Infinity };
  const byIp = requests.get(client) ?? { count: 0, expires: now + 15 * minute };
  if (byEmail.count >= 5 || byIp.count >= 20 || now - byEmail.last < minute) return 'limited';

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  const port = Number(SMTP_PORT || 587);
  if (!emailDeliveryConfigured()) return 'unavailable';
  transport ??= nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
  });

  byEmail.count++;
  byEmail.last = now;
  byIp.count++;
  requests.set(address, byEmail);
  requests.set(client, byIp);
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');

  try {
    await transport.sendMail({
      from: SMTP_FROM, to: { address: email },
      subject: 'Your Darja Fashion verification code',
      text: `Your Darja Fashion verification code is ${code}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
    });
    codes.set(key, { digest: hash(key, code), expires: Date.now() + 5 * minute, attempts: 5 });
    return 'sent';
  } catch {
    return 'unavailable';
  }
}

function verifyCode(email, purpose, code) {
  const key = purpose + ':' + email;
  const entry = codes.get(key);
  if (!entry || entry.expires <= Date.now()) {
    codes.delete(key);
    return false;
  }
  const matches = timingSafeEqual(entry.digest, hash(key, code));
  if (matches || --entry.attempts === 0) codes.delete(key);
  return matches;
}

module.exports = { sendCode, verifyCode };
