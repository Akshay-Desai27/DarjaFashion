import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';

export default function AdminStock({ onExpired, orderRevision }) {
  const { products, loading, error: catalogError, refresh } = useCatalog();
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const selected = params.get('product') ?? '';
  const matches = products.filter(product => `${product.name} ${product.id} ${product.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  const product = matches.find(item => String(item.id) === selected) ?? matches[0];

  return <>
    <h1>Stock</h1>
    <section className="admin-panel">
      <div className="admin-toolbar">
        <label className="admin-search"><Search size={17} /><input aria-label="Find a product for stock editing" placeholder="Search name, ID or category"
          value={query} onChange={event => { setQuery(event.target.value); setParams({}, { replace: true }); }} /></label>
        <select aria-label="Product" value={product ? String(product.id) : ''} onChange={event => setParams({ product: event.target.value }, { replace: true })}>
          {!matches.length && <option value="">No products found</option>}
          {matches.map(item => <option key={item.id} value={item.id}>{item.name} · {item.category}</option>)}
        </select>
      </div>
      {catalogError && <p className="admin-empty" role="alert">Could not refresh the catalog. <button type="button" onClick={refresh}>Retry</button></p>}
      {loading && <p className="admin-empty" role="status">Loading products…</p>}
      {!loading && product && <StockGrid key={product.id} product={product} onExpired={onExpired} orderRevision={orderRevision} />}
    </section>
  </>;
}

function StockGrid({ product, onExpired, orderRevision }) {
  const [grid, setGrid] = useState(null);
  const [editing, setEditing] = useState(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const route = '/api/stock/' + product.id;

  useEffect(() => {
    const controller = new AbortController();
    fetch(route, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Could not load stock for this product.');
      const data = await response.json();
      if (!controller.signal.aborted) setGrid(data);
    }).catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [route, revision, orderRevision]);

  async function save(event) {
    event.preventDefault();
    const { color, size, quantity: expectedQuantity } = editing;
    const quantity = Number(value);
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/stock/' + product.id, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color, size, quantity, expectedQuantity }),
      });
      if (response.status === 401) return onExpired();
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) {
          setEditing(null);
          setRevision(current => current + 1);
        }
        throw new Error(data?.message || 'Could not save stock.');
      }
      setGrid(previous => ({ ...previous, quantities: {
        ...previous.quantities, [color]: { ...previous.quantities[color], [size]: quantity },
      } }));
      setMessage(`${color} / ${size} updated to ${quantity}.`);
      setEditing(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="admin-stock-heading">
      <h2>{product.name}</h2>
      <button type="button" disabled={busy} onClick={() => { setError(''); setEditing(null); setRevision(current => current + 1); }}>Refresh stock</button>
    </div>
    {error && <p className="admin-empty" role="alert">{error}</p>}
    {message && <p className="admin-empty" role="status">{message}</p>}
    {!grid && !error && <p className="admin-empty" role="status">Loading stock…</p>}
    {editing && <form className="admin-stock-edit" onSubmit={save}>
      <label>{editing.color} / {editing.size} <input type="number" aria-label="Stock quantity" min="0" max="999999" step="1" required
        value={value} onChange={event => setValue(event.target.value)} disabled={busy} /></label>
      <button type="submit" className="admin-primary-action" disabled={busy}>Save stock</button>
      <button type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
    </form>}
    {grid && <div className="admin-table-wrap admin-stock-table" role="region" aria-label="Stock by size and colour" tabIndex={0}><table>
      <thead><tr><th scope="col">Size</th>{grid.colors.map(color => <th scope="col" key={color}>{color}</th>)}</tr></thead>
      <tbody>{grid.sizes.map(size => <tr key={size}>
        <th scope="row">{size}</th>
        {grid.colors.map(color => {
          const quantity = grid.quantities[color][size];
          return <td key={color}><button type="button" data-empty={quantity === 0} disabled={busy}
            aria-label={`Edit ${color}, ${size}, ${quantity} in stock`}
            onClick={() => { setEditing({ color, size, quantity }); setValue(String(quantity)); setMessage(''); setError(''); }}>
            {quantity}
          </button></td>;
        })}
      </tr>)}</tbody>
    </table></div>}
  </>;
}
