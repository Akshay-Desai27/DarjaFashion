import OrderConfirmation from '../components/OrderConfirmation';
import '../styles/checkout.css';
import { formatAmount } from '../data/formatAmount';
import { useAuth } from '../context/AuthContext';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { ArrowRight, Banknote, CreditCard, Landmark, MapPin, Smartphone, Wallet } from 'lucide-react';

const onlineMethods = [
  ['upi', 'UPI', Smartphone],
  ['card', 'Credit or debit card', CreditCard],
  ['netbanking', 'Net banking', Landmark],
  ['wallet', 'Wallets', Wallet],
  ['all', 'All Razorpay methods', ArrowRight],
];

let scriptPromise;

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      scriptPromise = undefined;
      reject(new Error('Razorpay Checkout couldn’t load. Try again.'));
    };
    document.head.append(script);
  });
  return scriptPromise;
}

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();

  // Extract address details passed from AddressDetails page
  const addressDetails = location.state?.addressDetails;

  const [gatewayState, setGatewayState] = useState('checking');
  const [gatewayRetry, setGatewayRetry] = useState(0);
  const razorpayTest = gatewayState === 'ready';
  const [method, setMethod] = useState('COD');
  const onlineMethod = onlineMethods.find(([id]) => id === method);
  const [verifyOnly, setVerifyOnly] = useState(false);
  const inFlight = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetch('/api/auth/orders/payment-options', {
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('Payment options unavailable');
      return response.json();
    }).then(data => {
      if (!controller.signal.aborted) setGatewayState(data.razorpayTest ? 'ready' : 'unconfigured');
    }).catch(() => {
      if (!controller.signal.aborted) setGatewayState('error');
    });
    return () => controller.abort();
  }, [user, gatewayRetry]);

  const shippingCharge = placedOrder ? placedOrder.shippingPaise / 100 : addressDetails?.state.trim().toLowerCase() === 'maharashtra' ? 69 : 79;
  const subtotal = placedOrder ? placedOrder.subtotalPaise / 100 : cartTotal;
  const finalTotal = placedOrder ? placedOrder.totalPaise / 100 : subtotal + shippingCharge;

  async function orderRequest(path, body) {
    const response = await fetch('/api/auth/orders' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
      body: JSON.stringify({ ...body, checkoutKey: location.state.checkoutKey }),
    });
    if (response.status === 401) throw new Error('Your session expired. Sign out and sign in again.');
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.message || 'Could not confirm the order. Try again.');
    return data;
  }

  function finishOrder(order) {
    setPlacedOrder(order);
    clearCart();
  }

  async function verifyPayment(payload) {
    const result = await orderRequest('/verify-razorpay', payload);
    if (result.id) finishOrder(result);
    return result;
  }

  async function handleConfirmOrder() {
    if (inFlight.current || placedOrder) return;
    if (!user) { navigate('/account'); return; }
    if (!cartItems.length) { navigate('/cart'); return; }
    if (onlineMethod && !razorpayTest && !verifyOnly) return;

    setCheckoutError('');
    setConfirming(true);
    inFlight.current = true;
    try {
      if (verifyOnly) {
        const result = await verifyPayment();
        if (result.pending) setCheckoutError('Razorpay has not captured the test payment yet. Check the payment status again.');
        return;
      }

      const order = await orderRequest('', {
        paymentMethod: onlineMethod ? 'RAZORPAY_TEST' : 'COD', address: addressDetails,
        expectedTotalPaise: Math.round(finalTotal * 100),
        items: cartItems.map(({ product, quantity, size, color }) => ({
          id: String(product.id), quantity, size, color,
        })),
      });
      if (order.id) {
        finishOrder(order);
        return;
      }
      const existing = await verifyPayment();
      if (existing.id) return;
      await loadRazorpay();
      await new Promise((resolve, reject) => {
        const checkout = new window.Razorpay({
          key: order.key, order_id: order.orderId, amount: order.totalPaise, currency: 'INR',
          name: 'Darja Fashion', description: 'Test payment',
          ...(method !== 'all' && { config: { display: {
            blocks: { preferred: { name: onlineMethod[1], instruments: [{ method }] } },
            sequence: ['block.preferred'],
            preferences: { show_default_blocks: true },
          } } }),
          modal: { ondismiss: resolve },
          handler: payload => {
            setVerifyOnly(true);
            verifyPayment(payload).then(result => {
              if (result.pending) setCheckoutError('Payment received. Wait for capture, then check the payment status.');
              resolve();
            }, reject);
          },
        });
        checkout.open();
      });
    } catch (failure) {
      setCheckoutError(failure.message);
    } finally {
      inFlight.current = false;
      setConfirming(false);
    }
  }

  // If someone navigates here without going through checkout, redirect them
  if (!addressDetails || !location.state?.checkoutKey) {
    return <div className="checkout-glass"><div className="checkout-shell">
      <section className="checkout-panel checkout-empty">
        <h1>Delivery address needed</h1>
        <p>Add your address before proceeding to payment.</p>
        <button type="button" className="checkout-primary" onClick={() => navigate('/cart')}>Go to cart</button>
      </section>
    </div></div>;
  }

  return (
    <div className="checkout-glass">
      <div className="checkout-shell">

        <header className="checkout-heading">
          <nav aria-label="Checkout steps"><ol className="checkout-steps">
            <li>Delivery</li><li aria-current="step">Payment</li>
          </ol></nav>
          <h1>Payment</h1>
        </header>
        <div className="checkout-grid checkout-payment-grid">
          <div className="checkout-payment-stack">
            <section className="checkout-panel checkout-delivery-card" aria-labelledby="payment-delivery">
              <div>
                <h2 id="payment-delivery" className="checkout-panel-title"><span><MapPin size={19} /></span>Deliver to {addressDetails.fullName}</h2>
                <address>{addressDetails.street}, {addressDetails.city}, {addressDetails.state} {addressDetails.pincode}<br />{addressDetails.phone}</address>
              </div>
              <button type="button" className="checkout-back" disabled={confirming || verifyOnly} onClick={() => navigate(-1)}>Edit address</button>
            </section>

            <section className="checkout-panel" aria-labelledby="payment-method">
              <h2 id="payment-method" className="checkout-panel-title"><span><CreditCard size={19} /></span>Payment method</h2>
              <fieldset className="checkout-payment-methods" disabled={confirming || verifyOnly || Boolean(placedOrder)}>
                <legend className="checkout-payment-legend">Choose how to pay</legend>
                <label><input type="radio" name="payment" checked={method === 'COD'} onChange={() => setMethod('COD')} />
                  <Banknote size={19} aria-hidden="true" /> Cash on Delivery
                </label>
                <h3>Razorpay Test Mode</h3>
                {gatewayState === 'checking' && <p role="status">Checking test payment availability…</p>}
                {gatewayState === 'unconfigured' && <p>Test payments are currently unavailable.</p>}
                {gatewayState === 'error' && <p role="status">Couldn’t check test payments. <button type="button" className="checkout-back"
                  onClick={() => { setGatewayState('checking'); setGatewayRetry(value => value + 1); }}>Retry</button></p>}
                {razorpayTest && <>
                  <p>Choose an option to open Razorpay’s test checkout.</p>
                  <div className="checkout-payment-options">{onlineMethods.map(([id, label, Icon]) => (
                    <label key={id}>
                      <input type="radio" name="payment" checked={method === id} onChange={() => setMethod(id)} />
                      <Icon size={18} aria-hidden="true" /> {label}
                    </label>
                  ))}</div>
                </>}
              </fieldset>
            </section>
          </div>

          <section className="checkout-panel checkout-payment-summary" aria-labelledby="payment-summary">
            <h2 id="payment-summary" className="checkout-panel-title">Order total</h2>
            <dl className="checkout-totals">
              <div><dt>Cart subtotal</dt><dd>{formatAmount(subtotal)}</dd></div>
              <div><dt>Shipping</dt><dd>{formatAmount(shippingCharge)}</dd></div>
              <div><dt>Total</dt><dd>{formatAmount(finalTotal)}</dd></div>
            </dl>
            {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
            <button type="button" disabled={confirming || Boolean(placedOrder) || (Boolean(onlineMethod) && !razorpayTest && !verifyOnly)}
              onClick={handleConfirmOrder} className="checkout-primary">
              {confirming ? 'Processing…' : verifyOnly ? 'Check payment status' : method === 'COD' ? 'Confirm order' : 'Pay in Test Mode'}
              {!confirming && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </section>
        </div>
      </div>
      {placedOrder && <OrderConfirmation order={placedOrder} onClose={() => navigate('/', { replace: true })} />}
    </div>
  );
};

export default Payment;
