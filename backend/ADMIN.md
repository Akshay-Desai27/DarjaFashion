# Darja admin dashboard

Open `/admin/login` and sign in with a six-digit code sent to the seeded admin email, or choose **Use password instead** if the admin account has a password. Storefront sign-in uses email codes. The admin overview is at `/admin/dashboard`. If sign-in was required to open an admin page, signing in returns you to that page.

## Local setup

1. Run `npm ci` in `backend`.
2. Set `ADMIN_EMAIL` to an email address you control and run `node scripts/seed-admin.js` from `backend`. Use an email that has no customer account. Optionally set \`ADMIN_PASSWORD\` (at least 14 characters, at most 72 bytes) to enable password sign-in for the new administrator.
3. Run `node server.js` in `backend` and `npm run dev` in `frontend`. Vite proxies `/api` to port 8000.

SQLite uses the existing `database/darja.sqlite` by default. `DARJA_SQLITE_PATH` can select an isolated database. The backend adds `admin_roles` and `admin_sessions` automatically. Admin sessions expire after eight hours and are revoked on sign-out.

## Deployment

Serve the React app and the Node `/api` endpoints on the same HTTPS origin. Configure the SPA fallback for `/admin/login` and other admin pages, set `NODE_ENV=production`, and provide a strong `JWT_SECRET` for the existing customer authentication. If running behind a proxy, configure Express's trust settings for the actual proxy topology before relying on per-IP rate limits.

The overview reads the customer count from SQLite. The Products section publishes to Adults, Kids, or Celebrities. Added items also appear in New arrivals on the home page. Upload one JPEG, PNG, or WebP image up to 3 MB. Products and images are saved in SQLite. Removing a product archives it or hides its bundled entry. Cash on Delivery checkout saves orders to SQLite. The Orders module shows the delivery details, item quantities, and charge breakdown. While the admin dashboard is open, it checks for new orders every five seconds. Online payments require a configured and verified gateway. Inventory, shipping tracking, and reports still need integration. Customer accounts use the email verification flow documented below.

## Customer email verification

Set `SMTP_HOST`, `SMTP_PORT` (defaults to 587), `SMTP_FROM` (a verified sender), and your provider’s `SMTP_USER` and `SMTP_PASSWORD` in the backend environment. Restart the backend. Port 465 uses implicit TLS and other ports require STARTTLS. Customer sign-in and new registrations use email verification. For local testing, run `npm run dev:local-otp` in the backend and open `http://localhost:5173/account`. Existing customers can sign in with `4949` in this mode. Admin email codes and customer sign-up require SMTP. The local customer test code cannot create an admin session. Codes expire after five minutes and are single-use. The current implementation keeps codes and send limits in memory, so run one Node instance unless you move that state to a shared store.

## Razorpay Test Mode

Set `RAZORPAY_TEST_KEY_ID` (starts with `rzp_test_`) and `RAZORPAY_TEST_KEY_SECRET` in the backend environment or `backend/.env`. Restart the backend and enable automatic payment capture in your Razorpay Test Mode Dashboard. Cash on Delivery stays available when test credentials are absent.

Checkout creates the Razorpay order on the server using catalog prices and shipping. A test order appears in Admin → Orders after the backend confirms its captured amount and currency. If verification is interrupted, return to the same payment page and retry verification. This integration accepts test keys only.

Razorpay Checkout offers UPI, cards, net banking and wallets, plus other methods enabled for your test account. To reconcile payments when the checkout tab closes, set `RAZORPAY_TEST_WEBHOOK_SECRET` and subscribe to `payment.captured` in the Test Dashboard using the same secret. Set the webhook URL to your publicly reachable HTTPS server at `/api/payments/razorpay-test/webhook`. A localhost-only server can still verify payments directly through checkout.

For local setup, add these variables to `backend/.env` and fill in the values from the Razorpay Test Dashboard:

```dotenv
RAZORPAY_TEST_KEY_ID=
RAZORPAY_TEST_KEY_SECRET=
RAZORPAY_TEST_WEBHOOK_SECRET=
```

The webhook secret is optional for localhost. Restart with `npm run dev:local-otp` from the backend folder. Sign in as a customer, add a product, and proceed to payment. The Razorpay choices appear once the server detects both test keys. Verify a sandbox payment and check its paid receipt and entry in Admin → Orders.

## Stock

Use Admin → Stock to edit each colour and size. The opening count is 28 units per variant, including newly added colours and sizes. Older orders are excluded from the opening count. Each new order checks and deducts stock in the same SQLite statement that saves the order. A stock conflict rolls back the entire order. Razorpay Test Mode checks stock before opening checkout and again at capture confirmation. Test checkouts do not reserve units between those checks.
