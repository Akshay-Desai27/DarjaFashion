import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { formatAmount } from '../data/formatAmount';
import { orderStatuses } from '../data/orderStatus';

const orderDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export default function AdminCustomerProfile({ onExpired }) {
  const { customerId } = useParams();
  const { state } = useLocation();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/customers/' + encodeURIComponent(customerId) + '?page=' + page, { signal: controller.signal })
      .then(async response => {
        if (response.status === 401) return onExpired();
        if (!response.ok) throw new Error(response.status === 404 ? 'Customer not found.' : 'Could not load the customer profile.');
        const data = await response.json();
        if (!controller.signal.aborted) { setResult(data); setError(''); }
      })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [customerId, page, retry, onExpired]);

  const customer = result?.customer;
  const address = result?.latestDelivery;
  const orders = result?.orders;
  const visibleName = customer?.name || [customer?.first_name, customer?.last_name].filter(Boolean).join(' ') || 'Customer #' + customerId;
  const birthdate = customer?.birthdate?.match(/^\d{4}-\d{2}-\d{2}$/) ? customer.birthdate.split('-').reverse().join('/') : '—';

  return <>
    <Link className="admin-orders-back" to="/admin/customers" state={state}><ArrowLeft size={16} /> Customers</Link>
    <h1>{visibleName}</h1>
    {error && <p role="alert">{error} <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button></p>}
    {!customer && !error && <p role="status">Loading customer…</p>}
    {customer && <>
      <div className="admin-metrics admin-order-detail-panels">
        <section className="admin-panel admin-integrations">
          <h2>Customer profile</h2>
          <dl className="admin-profile">
            <dt>ID</dt><dd>#{customer.id}</dd>
            <dt>Email</dt><dd>{customer.email || '—'}</dd>
            <dt>Phone</dt><dd>{customer.contact_number || '—'}</dd>
            <dt>Birthdate</dt><dd>{birthdate}</dd>
            {customer.gender && <><dt>Gender</dt><dd>{customer.gender}</dd></>}
          </dl>
        </section>
        <section className="admin-panel admin-integrations">
          <h2>Latest delivery address</h2>
          {address ? <address className="admin-customer-address">
            <strong>{address.fullName}</strong>
            <span>{address.street}, {address.city}, {address.state} {address.pincode}</span>
            <span>{address.phone}</span>
          </address> : <p>No delivery address on file.</p>}
        </section>
      </div>
      <section className="admin-panel admin-customer-orders" aria-labelledby="customer-order-history">
        <div className="admin-stock-heading"><h2 id="customer-order-history">Order history</h2><span>{orders.total} {orders.total === 1 ? 'order' : 'orders'}</span></div>
        {orders.rows.length > 0 ? <ul>
          {orders.rows.map(order => <li key={order.id}>
            <div>
              <Link to={'/admin/orders/' + order.id}>Order #{order.id} <ArrowUpRight size={15} aria-hidden="true" /></Link>
              <small>{orderDate.format(new Date(order.created_at))} · {orderStatuses[order.status] ?? order.status}</small>
              <span>{order.items.map(item => `${item.name} × ${item.quantity}`).join(', ')}</span>
            </div>
            <div><strong>{formatAmount(order.total_paise / 100)}</strong>
              <small>{order.payment_method === 'COD' ? 'Cash on Delivery' : 'Razorpay Test'} · {order.payment_status === 'paid' ? 'Paid' : 'Pending'}</small></div>
          </li>)}
        </ul> : <p className="admin-empty">This customer hasn’t placed any orders.</p>}
        {orders.total > orders.pageSize && <footer className="admin-pagination">
          <span>Page {page} of {Math.ceil(orders.total / orders.pageSize)}</span>
          <div>
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <button type="button" disabled={page * orders.pageSize >= orders.total} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </footer>}
      </section>
    </>}
  </>;
}
