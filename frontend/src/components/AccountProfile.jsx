import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Heart, LogOut, Mail, Package, Phone, Truck } from 'lucide-react';
import { formatAmount } from '../data/formatAmount';
import { orderStatuses } from '../data/orderStatus';
import '../styles/checkout.css';
import '../styles/account.css';

const steps = ['placed', 'preparing', 'shipped', 'delivered'];
const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

function OrderCard({ order, featured }) {
  const step = steps.indexOf(order.status);
  const delivery = order.shipping_address;
  return <article className="checkout-panel account-order">
    <header className="account-order-header">
      <div><small>{featured ? 'Latest order' : date.format(new Date(order.created_at))}</small><h3>Order #{order.id}</h3></div>
      <span className="account-status" data-status={order.status}>{orderStatuses[order.status]}</span>
    </header>
    {featured && <p className="account-order-date">Placed {date.format(new Date(order.created_at))}</p>}
    {step >= 0 && <ol className="account-timeline" aria-label="Order progress">
      {steps.map((status, index) => <li key={status} data-reached={index <= step} aria-current={index === step ? 'step' : undefined}>
        <span aria-hidden="true">{index <= step ? <Check size={15} /> : index === 2 ? <Truck size={15} /> : <Package size={15} />}</span>
        {orderStatuses[status]}
      </li>)}
    </ol>}
    {(order.courier || order.tracking_number || order.tracking_url) && <div className="account-tracking">
      {order.courier && <strong>{order.courier}</strong>}
      {order.tracking_number && <span>Tracking {order.tracking_number}</span>}
      {order.tracking_url && <a href={order.tracking_url} target="_blank" rel="noopener noreferrer">Track shipment <ArrowRight size={15} /></a>}
    </div>}
    {order.status === 'shipped' && !order.tracking_number && !order.tracking_url && <p>Shipment tracking details haven’t been added yet.</p>}
    <details className="account-order-details">
      <summary>Order details <span>{formatAmount(order.total_paise / 100)} <ChevronDown size={16} /></span></summary>
      <ul className="checkout-items">
        {order.items.map((item, index) => <li key={index}>
          <div><strong>{item.name}</strong><small>{[item.category, item.color, item.size, 'Qty ' + item.quantity].filter(Boolean).join(' · ')}</small>
            <span>{formatAmount(item.linePaise / 100)}</span></div>
        </li>)}
      </ul>
      <p>{order.payment_method === 'COD' ? 'Cash on Delivery' : 'Razorpay Test Mode'} · {order.payment_status === 'paid' ? 'Paid' : 'Payment pending'}</p>
      <address>{delivery.fullName}<br />{delivery.street}, {delivery.city}, {delivery.state} {delivery.pincode}</address>
    </details>
  </article>;
}

export default function AccountProfile({ user, logout }) {
  const [view, setView] = useState('all');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function load() {
      try {
        const response = await fetch('/api/auth/orders?' + new URLSearchParams({ view, page }), {
          headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }, signal: controller.signal,
        });
        if (response.status === 401) throw new Error('Your session expired. Sign out and sign in again.');
        if (!response.ok) throw new Error('Could not load your orders.');
        const data = await response.json();
        if (!controller.signal.aborted) {
          const lastPage = Math.max(1, Math.ceil(data.total / 10));
          if (page > lastPage) { setPage(lastPage); return; }
          setResult(data);
          setError('');
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(load, 15000);
      }
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [view, page, retry]);

  function show(nextView, nextPage = 1) {
    setError('');
    setResult(null);
    setPage(nextPage);
    setView(nextView);
  }

  return <div className="checkout-glass"><div className="checkout-shell">
    <header className="checkout-heading account-heading">
      <div><h1>My Account</h1><p>Welcome back, {user.first_name || user.name || 'shopper'}.</p></div>
      <button className="checkout-back" type="button" onClick={logout}><LogOut size={17} /> Sign out</button>
    </header>
    <div className="account-grid">
      <aside className="checkout-panel account-contact">
        <h2>Your profile</h2>
        <p><Mail size={17} aria-hidden="true" /> {user.email}</p>
        {user.contact_number && <p><Phone size={17} aria-hidden="true" /> {user.contact_number}</p>}
        <Link className="checkout-back" to="/wishlist"><Heart size={17} aria-hidden="true" /> My Favorites</Link>
      </aside>
      <section className="account-orders" aria-labelledby="account-order-heading">
        <div className="account-order-header">
          <h2 id="account-order-heading">My orders</h2>
          <div className="account-filters" role="group" aria-label="Filter orders">
            <button type="button" aria-pressed={view === 'all'} onClick={() => view !== 'all' && show('all')}>All orders</button>
            <button type="button" aria-pressed={view === 'current'} onClick={() => view !== 'current' && show('current')}>Current orders</button>
          </div>
        </div>
        {error && <p role="alert">{error} <button className="checkout-back" type="button" onClick={() => setRetry(value => value + 1)}>Retry</button></p>}
        {!result && !error && <p role="status">Loading your orders…</p>}
        {result?.rows.map((order, index) => <OrderCard key={order.id} order={order} featured={view === 'all' && page === 1 && index === 0} />)}
        {result && !result.rows.length && <div className="checkout-panel account-no-orders">
          <Package size={28} aria-hidden="true" /><h3>{view === 'all' ? 'No orders yet' : 'No current orders'}</h3>
          {view === 'all' && <Link className="checkout-back" to="/#home-collections">Shop the collections <ArrowRight size={17} /></Link>}
        </div>}
        {result?.total > 10 && <div className="account-filters" aria-label="Order pages">
          <button type="button" disabled={page <= 1} onClick={() => show(view, page - 1)}>Previous</button>
          <button type="button" disabled={page * 10 >= result.total} onClick={() => show(view, page + 1)}>Next</button>
        </div>}
      </section>
    </div>
  </div></div>;
}
