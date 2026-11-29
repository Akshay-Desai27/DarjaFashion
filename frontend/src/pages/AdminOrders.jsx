import { orderStatuses } from '../data/orderStatus';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, X } from 'lucide-react';
import { formatAmount } from '../data/formatAmount';

const orderDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});
const gatewayMethods = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay Later' };
const paymentLabel = order => order.payment_method === 'RAZORPAY_TEST'
  ? ['Razorpay Test', gatewayMethods[order.gateway_method], 'Paid'].filter(Boolean).join(' · ') : 'Cash on Delivery · Pending';
const amount = paise => formatAmount(paise / 100);

export function OrderAlerts({ onExpired, onUpdate }) {
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let latest;
    let timer;

    async function poll() {
      try {
        const query = latest === undefined ? '' : '?after=' + latest;
        const response = await fetch('/api/admin/orders/updates' + query, { signal: controller.signal });
        if (response.status === 401) { onExpired(); return; }
        if (!response.ok) return;
        const data = await response.json();
        if (controller.signal.aborted) return;
        latest = data.latest;
        if (data.count) {
          setNotice(previous => ({ id: data.orderId, count: data.count + (previous?.count ?? 0) }));
          onUpdate(data.latest);
        }
      } catch {
        // Retry a failed connection on the next poll.
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 5000);
      }
    }

    poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [onExpired, onUpdate]);

  if (!notice) return null;
  return <aside className="admin-order-toast" aria-label="Order notifications">
    <ShoppingBag size={21} aria-hidden="true" />
    <div><div role="status"><strong>{notice.count === 1 ? 'New order received' : `${notice.count} new orders received`}</strong></div>
      <Link to={'/admin/orders/' + notice.id} onClick={() => setNotice(null)}>View order #{notice.id}</Link></div>
    <button type="button" aria-label="Dismiss order notification" onClick={() => setNotice(null)}><X size={17} /></button>
  </aside>;
}

export default function AdminOrders({ onExpired, revision }) {
  const { orderId } = useParams();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const endpoint = orderId ? '/' + orderId : '?page=' + page;

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/orders' + endpoint, { signal: controller.signal })
      .then(async response => {
        if (response.status === 401) return onExpired();
        if (!response.ok) throw new Error(response.status === 404 ? 'Order not found.' : 'Could not load orders.');
        const data = await response.json();
        if (!controller.signal.aborted) { setResult({ endpoint, data }); setError(''); }
      })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [endpoint, onExpired, revision, retry]);

  const data = result?.endpoint === endpoint ? result.data : null;
  return <>
    {orderId && <Link className="admin-orders-back" to="/admin/orders"><ArrowLeft size={16} />All orders</Link>}
    <h1>{orderId ? 'Order #' + orderId : 'Orders'}</h1>
    {error && <p role="alert">{error} <button type="button" onClick={() => setRetry(retry + 1)}>Retry</button></p>}
    {!data && !error && <p role="status">Loading {orderId ? 'order' : 'orders'}…</p>}
    {data && (orderId ? <OrderDetails key={data.id} order={data} onExpired={onExpired} onSaved={() => setRetry(value => value + 1)} /> :
      <section className="admin-panel" aria-label="Order list">
        <div className="admin-table-wrap admin-orders-scroll admin-mobile-cards" role="region" aria-label="Scrollable order list" tabIndex={0}><table role="table">
          <thead role="rowgroup"><tr role="row">{['Order', 'Placed', 'Customer', 'T-shirts ordered', 'Quantity', 'Total', 'Payment', 'Status'].map(column =>
            <th scope="col" role="columnheader" key={column}>{column}</th>)}</tr></thead>
          <tbody role="rowgroup">{data.rows.map(order => <tr role="row" key={order.id}>
            <td role="cell" data-label="Order"><Link to={'/admin/orders/' + order.id}>#{order.id}</Link></td>
            <td role="cell" data-label="Placed">{orderDate.format(new Date(order.created_at))}</td>
            <td role="cell" data-label="Customer"><div>{order.customer_name}<br /><small>{order.customer_email}</small></div></td>
            <td role="cell" data-label="T-shirts" className="admin-order-items-cell">{order.items?.length ? <ul className="admin-order-items">
              {order.items.map((item, index) => <li key={index}>
                <strong>{item.name} × {item.quantity}</strong>
                <small>{item.color} · {item.category}</small>
              </li>)}
            </ul> : '—'}</td>
            <td role="cell" data-label="Quantity">{order.quantity}</td><td role="cell" data-label="Total">{amount(order.total_paise)}</td>
            <td role="cell" data-label="Payment">{paymentLabel(order)}</td><td role="cell" data-label="Status">{orderStatuses[order.status]}</td>
          </tr>)}{!data.rows.length && <tr role="row"><td role="cell" colSpan={8}>No orders yet.</td></tr>}</tbody>
        </table></div>
        <footer className="admin-pagination"><span>{data.total} {data.total === 1 ? 'order' : 'orders'}</span>
          <div>
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <button type="button" disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)}>Next</button>
        </div></footer>
      </section>)}
  </>;
}

function OrderDetails({ order, onExpired, onSaved }) {
  const address = order.shipping_address;
  return <>
    <div className="admin-metrics admin-order-detail-panels">
      <section className="admin-panel admin-integrations"><h2>Customer and delivery</h2>
        <p>{order.customer_name}</p><p>{order.customer_email}</p><p>{address.phone}</p>
        <p>{address.street}, {address.city}, {address.state} {address.pincode}</p>
      </section>
      <section className="admin-panel admin-integrations"><h2>Order and payment</h2>
        <p>{orderDate.format(new Date(order.created_at))} IST</p>
        <p>Order status: {orderStatuses[order.status]}</p><p>{paymentLabel(order)}</p>
        {order.gateway_payment_id && <p>Payment reference: {order.gateway_payment_id}</p>}
        <dl className="admin-profile">
          <dt>Subtotal</dt><dd>{amount(order.subtotal_paise)}</dd>
          <dt>Discount</dt><dd>{amount(order.discount_paise)}</dd>
          <dt>Shipping</dt><dd>{amount(order.shipping_paise)}</dd>
          <dt>{order.payment_status === 'paid' ? 'Total paid' : 'Total due'}</dt><dd><strong>{amount(order.total_paise)}</strong></dd>
        </dl>
      </section>
    </div>
    <TrackingForm order={order} onExpired={onExpired} onSaved={onSaved} />
    <section className="admin-panel admin-table-wrap admin-mobile-cards" aria-label="Items ordered"><table role="table">
      <thead role="rowgroup"><tr role="row">{['Product', 'Color', 'Size', 'Quantity', 'Unit price', 'Line total'].map(column =>
        <th scope="col" role="columnheader" key={column}>{column}</th>)}</tr></thead>
      <tbody role="rowgroup">{order.items.map((item, index) => <tr role="row" key={index}>
        <td role="cell" data-label="Product"><div>{item.name}<br /><small>{item.category} · #{item.id}</small></div></td>
        <td role="cell" data-label="Colour">{item.color}</td><td role="cell" data-label="Size">{item.size}</td><td role="cell" data-label="Quantity">{item.quantity}</td>
        <td role="cell" data-label="Unit price">{amount(item.unitPaise)}</td><td role="cell" data-label="Line total">{amount(item.linePaise)}</td>
      </tr>)}</tbody>
    </table></section>
  </>;
}

function TrackingForm({ order, onExpired, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/orders/' + order.id + '/tracking', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields),
      });
      if (response.status === 401) return onExpired();
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || 'Could not save tracking.');
      setNotice({ text: 'Tracking updated.' });
      onSaved();
    } catch (error) {
      setNotice({ text: error.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  return <section className="admin-panel admin-integrations admin-tracking-panel">
    <h2>Shipment tracking</h2>
    <form onSubmit={save}>
      <div className="admin-product-fields">
        <label>Order status<select name="status" defaultValue={order.status}>
          {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Courier (optional)<input name="courier" maxLength={100} defaultValue={order.courier ?? ''} /></label>
        <label>Tracking number (optional)<input name="trackingNumber" maxLength={100} defaultValue={order.tracking_number ?? ''} /></label>
        <label>Tracking link (optional)<input name="trackingUrl" type="url" maxLength={500} defaultValue={order.tracking_url ?? ''} placeholder="https://" /></label>
      </div>
      <div className="admin-dialog-actions"><button type="submit" className="admin-primary-action" disabled={saving}>{saving ? 'Saving…' : 'Save tracking'}</button></div>
      {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
    </form>
  </section>;
}
