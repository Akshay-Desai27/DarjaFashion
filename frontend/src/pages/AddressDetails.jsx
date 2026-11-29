import '../styles/checkout.css';
import { getProductColorPreview } from '../data/productColors';
import { formatAmount } from '../data/formatAmount';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const AddressDetails = () => {
  const navigate = useNavigate();
  const { cartItems, cartTotal } = useCart();
  const { user } = useAuth();
  
  const [formData, setFormData] = useState({
    fullName: user ? user.name : '',
    phone: null,
    street: '',
    city: '',
    state: '',
    pincode: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [retrievedPhone, setRetrievedPhone] = useState('');
  const savedPhone = user?.contact_number;
  const phone = formData.phone ?? savedPhone ?? retrievedPhone;

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!user || savedPhone !== undefined || !token) return;
    const controller = new AbortController();
    fetch('/api/auth/profile', {
      headers: { Authorization: 'Bearer ' + token },
      signal: controller.signal,
    })
      .then(response => response.ok ? response.json() : null)
      .then(profile => { if (!controller.signal.aborted) setRetrievedPhone(profile?.contact_number ?? ''); })
      .catch(() => {});
    return () => controller.abort();
  }, [user, savedPhone]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (submitting) return;
    if (!cartItems.length) { navigate('/cart'); return; }
    if (!user) { navigate('/account'); return; }

    const checkoutKey = crypto.randomUUID();
    const addressDetails = { ...formData, phone };
    setSubmitting(true);
    setCheckoutError('');
    try {
      const response = await fetch('/api/auth/orders/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
        body: JSON.stringify({ checkoutKey, address: addressDetails,
          items: cartItems.map(({ product, size, color, quantity }) => ({ id: String(product.id), size, color, quantity })),
        }),
      });
      if (response.status === 401) throw new Error('Your session expired. Sign out and sign in again.');
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.message || 'Could not continue to payment. Try again.');
      }
      navigate('/payment', { state: { addressDetails, checkoutKey } });
    } catch (failure) {
      setCheckoutError(failure.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    ['fullName', 'Full name', 'text', 'name'],
    ['phone', 'Contact number', 'tel', 'tel'],
    ['street', 'Street address / flat no.', 'text', 'street-address'],
    ['city', 'City', 'text', 'address-level2'],
    ['state', 'State', 'text', 'address-level1'],
    ['pincode', 'PIN code', 'text', 'postal-code'],
  ];

  if (!cartItems.length) {
    return <div className="checkout-glass"><div className="checkout-shell">
      <section className="checkout-panel checkout-empty">
        <ShoppingBag size={30} aria-hidden="true" />
        <h1>Your cart is empty</h1>
        <button type="button" className="checkout-primary" onClick={() => navigate('/adults')}>Shop T-shirts <ArrowRight size={18} /></button>
      </section>
    </div></div>;
  }

  return <div className="checkout-glass">
    <div className="checkout-shell">
      <button type="button" onClick={() => navigate(-1)} className="checkout-back"><ArrowLeft size={18} /> Back to cart</button>
      <header className="checkout-heading">
        <nav aria-label="Checkout steps"><ol className="checkout-steps">
          <li aria-current="step">Delivery</li><li><ArrowRight size={14} aria-hidden="true" /> Payment</li>
        </ol></nav>
        <h1>Checkout</h1>
      </header>

      <div className="checkout-grid">
        <section className="checkout-panel" aria-labelledby="checkout-address">
          <h2 id="checkout-address" className="checkout-panel-title"><span><MapPin size={20} /></span>Shipping address</h2>
          <form onSubmit={handleSubmit} className="checkout-form">
            {fields.map(([name, label, type, autoComplete]) => <label key={name} className={name === 'street' ? 'checkout-wide' : undefined}>
              <span>{label} <span className="checkout-required" aria-hidden="true">*</span></span>
              <input name={name} type={type} autoComplete={autoComplete} value={name === 'phone' ? phone : formData[name]}
                onChange={handleChange} required inputMode={name === 'pincode' ? 'numeric' : undefined}
                maxLength={name === 'pincode' ? 6 : undefined} />
            </label>)}
            {checkoutError && <p className="checkout-error checkout-wide" role="alert">{checkoutError}</p>}
            <button className="checkout-primary checkout-wide" type="submit" disabled={submitting}>
              {submitting ? 'Continuing…' : 'Proceed to payment'} <ArrowRight size={19} aria-hidden="true" />
            </button>
          </form>
        </section>

        <section className="checkout-panel checkout-summary" aria-labelledby="checkout-summary-title">
          <h2 id="checkout-summary-title" className="checkout-panel-title"><span><ShoppingBag size={20} /></span>Order summary</h2>
          <ul className="checkout-items">
            {cartItems.map(item => <li key={JSON.stringify([item.product.id, item.size, item.color])}>
              <img src={getProductColorPreview(item.product, item.color).image} alt="" loading="lazy" />
              <div>
                <strong>{item.product.name}</strong>
                <small>{[item.color, item.size, 'Qty ' + item.quantity].filter(Boolean).join(' · ')}</small>
                <span>{formatAmount((item.product.salePrice || item.product.basePrice) * item.quantity)}</span>
              </div>
            </li>)}
          </ul>
          <dl className="checkout-totals">
            <div><dt>Shipping</dt><dd>Calculated at payment</dd></div>
            <div><dt>Cart subtotal</dt><dd>{formatAmount(cartTotal)}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  </div>;
};

export default AddressDetails;
