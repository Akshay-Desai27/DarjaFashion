const { createHmac, timingSafeEqual } = require('node:crypto');

function testKey() {
  const key = process.env.RAZORPAY_TEST_KEY_ID;
  return /^rzp_test_[A-Za-z0-9]+$/.test(key ?? '') && process.env.RAZORPAY_TEST_KEY_SECRET ? key : null;
}

async function gateway(path, body) {
  const credentials = Buffer.from(testKey() + ':' + process.env.RAZORPAY_TEST_KEY_SECRET).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + credentials, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Razorpay Test Mode request failed');
  return response.json();
}

function validSignature(orderId, paymentId, signature) {
  if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', process.env.RAZORPAY_TEST_KEY_SECRET)
    .update(orderId + '|' + paymentId).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

function validWebhook(body, signature) {
  const secret = process.env.RAZORPAY_TEST_WEBHOOK_SECRET;
  if (!secret || !Buffer.isBuffer(body) || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

module.exports = { gateway, testKey, validSignature, validWebhook };
