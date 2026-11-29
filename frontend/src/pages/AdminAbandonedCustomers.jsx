import { useEffect, useState } from 'react';
import { formatAmount } from '../data/formatAmount';

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});
const headers = ['Customer', 'Email', 'Phone', 'Cart items', 'Cart subtotal', 'Reached payment'];

export default function AdminAbandonedCustomers({ onExpired }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function load() {
      try {
        const response = await fetch('/api/admin/orders/abandoned?page=' + page, { signal: controller.signal });
        if (response.status === 401) return onExpired();
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(result.total / 20));
        if (page > lastPage) { setPage(lastPage); return; }
        setData(result);
        setError('');
      } catch {
        if (!controller.signal.aborted) setError('Could not load checkouts. Retrying…');
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(load, 10000);
      }
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [page, onExpired]);

  function goTo(nextPage) {
    setData(null);
    setPage(nextPage);
  }

  return <>
    <h1>Abandoned Customers</h1>
    <p>Customers who reached payment and haven’t completed checkout yet.</p>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading checkouts…</p>}
    {data && <section className="admin-panel" aria-label="Incomplete checkouts">
      <div className="admin-table-wrap admin-orders-scroll admin-mobile-cards" role="region" aria-label="Scrollable incomplete checkouts" tabIndex={0}>
        <table role="table">
          <thead role="rowgroup"><tr role="row">{headers.map(header => <th key={header} scope="col" role="columnheader">{header}</th>)}</tr></thead>
          <tbody role="rowgroup">{data.rows.map(row => <tr role="row" key={row.customer_id}>
            <td role="cell" data-label="Customer">{row.customer_name}</td><td role="cell" data-label="Email">{row.customer_email}</td><td role="cell" data-label="Phone">{row.phone}</td>
            <td role="cell" data-label="Cart items" className="admin-order-items-cell"><ul className="admin-order-items">
              {row.items.map((item, index) => <li key={index}>
                <strong>{item.name} × {item.quantity}</strong>
                <small>{item.category} · {item.color} · {item.size} · {formatAmount(item.unitPaise / 100)} each</small>
              </li>)}
            </ul></td>
            <td role="cell" data-label="Cart subtotal">{formatAmount(row.subtotal_paise / 100)}</td>
            <td role="cell" data-label="Reached payment">{dateFormat.format(new Date(row.started_at))}</td>
          </tr>)}
          {!data.rows.length && <tr role="row"><td role="cell" colSpan={headers.length}>No incomplete checkouts.</td></tr>}</tbody>
        </table>
      </div>
      <footer className="admin-pagination">
        <span>{data.total} incomplete {data.total === 1 ? 'checkout' : 'checkouts'}</span>
        <div>
          <button type="button" disabled={page === 1} onClick={() => goTo(page - 1)}>Previous</button>
          <button type="button" disabled={page * 20 >= data.total} onClick={() => goTo(page + 1)}>Next</button>
        </div>
      </footer>
    </section>}
  </>;
}
