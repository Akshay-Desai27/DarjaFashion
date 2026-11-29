import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, PackageCheck, TriangleAlert } from 'lucide-react';

export default function AdminStockAlerts({ orderRevision, onExpired }) {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function load() {
      try {
        const response = await fetch('/api/admin/stock/alerts', { signal: controller.signal });
        if (response.status === 401) return onExpired();
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) {
          setAlerts(data.alerts);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(load, 15000);
      }
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [orderRevision, onExpired]);

  return <section className="admin-panel admin-stock-alerts" aria-labelledby="admin-stock-alert-title">
    <header className="admin-stock-alert-header">
      <h2 id="admin-stock-alert-title"><TriangleAlert size={21} aria-hidden="true" /> Stock alert</h2>
      <Link to="/admin/stock">View stock <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </header>
    {error && <p role="status">Couldn’t refresh stock alerts. Retrying…</p>}
    {!alerts && !error && <p role="status">Checking stock…</p>}
    {alerts?.length === 0 && <p className="admin-stock-alert-empty"><PackageCheck size={18} aria-hidden="true" /> No variants under 2 pieces.</p>}
    {alerts?.length > 0 && <ul className="admin-stock-alert-list">
      {alerts.map(({ productId, name, color, size, quantity }) =>
        <li key={JSON.stringify([productId, color, size])}>
          <Link to={'/admin/stock?' + new URLSearchParams({ product: productId })}>
            <strong>{name}</strong><small>{color} · {size}</small>
            <span data-sold-out={quantity === 0}>{quantity === 0 ? '0 · Out of stock' : '1 piece left'}</span>
          </Link>
        </li>)}
    </ul>}
  </section>;
}
