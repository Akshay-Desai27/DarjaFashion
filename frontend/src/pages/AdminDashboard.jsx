import AdminCustomerProfile from './AdminCustomerProfile';
import AdminStockAlerts from './AdminStockAlerts';
import AdminStock from './AdminStock';
import AdminCelebrityPhoto from '../components/AdminCelebrityPhoto';
import AdminCelebrityMerch from '../components/AdminCelebrityMerch';
import AdminAbandonedCustomers from './AdminAbandonedCustomers';
import AdminCustomerActions from '../components/AdminCustomerActions';
import AdminOrders, { OrderAlerts } from './AdminOrders';
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpRight, BarChart3, BellRing, CircleCheck, CircleDashed, CreditCard, LayoutDashboard, LogOut, Menu, Moon, Package, Boxes, Search, Settings, ShoppingBag, Sun, Truck, Users, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import AdminProductEdit from '../components/AdminProductEdit';
import AdminProductActions from '../components/AdminProductActions';
import { productCategories } from '../components/AdminProductClassification';
import '../styles/admin.css';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const modules = [
  ['dashboard', 'Overview', LayoutDashboard],
  ['orders', 'Orders', ShoppingBag],
  ['products', 'Products', Package],
  ['stock', 'Stock', Boxes],
  ['customers', 'Customers', Users],
  ['abandoned-customers', 'Abandoned Customers', ShoppingBag],
  ['settings', 'Settings', Settings],
];
const integrations = [
  ['Inventory', Package, 'violet', 'Stock tracking', 'Edit quantities by colour and size in Stock.', true],
  ['Payments', CreditCard, 'mint', 'Test mode', 'Cash on Delivery is available. Online checkout uses Razorpay test credentials.', true],
  ['Shipping', Truck, 'gold', 'Manual tracking', 'Add shipment updates and courier links in Orders.', true],
  ['Reports', BarChart3, 'sky', 'No reports', 'Order details are available in Orders. Sales reports are unavailable.', false],
  ['Notifications', BellRing, 'rose', 'Order alerts', 'New-order popups appear while the dashboard is open.', true],
];

function StoreIntegrations() {
  const availableCount = integrations.filter(([, , , , , available]) => available).length;
  return <section className="admin-panel admin-integration-graphic" aria-labelledby="store-integrations-heading">
    <div className="admin-integration-header">
      <h2 id="store-integrations-heading">Store integrations</h2>
      <div className="admin-integration-key">
        <span><CircleCheck size={16} aria-hidden="true" /> {availableCount} partly available</span>
        <span><CircleDashed size={16} aria-hidden="true" /> {integrations.length - availableCount} unavailable</span>
      </div>
    </div>
    <ul className="admin-integration-grid">
      {integrations.map(([label, Icon, tone, status, detail, available]) => {
        const StatusIcon = available ? CircleCheck : CircleDashed;
        return <li key={label} className="admin-integration-tile" data-tone={tone}>
          <div className="admin-integration-icon"><Icon size={27} aria-hidden="true" strokeWidth={1.8} /></div>
          <h3>{label}</h3>
          <span className="admin-integration-status"><StatusIcon size={15} aria-hidden="true" />{status}</span>
          <p>{detail}</p>
        </li>;
      })}
    </ul>
  </section>;
}

function exportCsv(filename, rows) {
  const content = rows.map(row => row.map(value => {
    const cell = String(value ?? '');
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(cell) ? "'" + cell : cell;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Overview({ count, orderRevision, onExpired }) {
  const { products: catalog } = useCatalog();
  return <>
    <div className="admin-hero"><div><p>STORE OVERVIEW</p><h1>Darja Fashion</h1><span>Manage your storefront catalog and customer accounts.</span></div><Link to="/">View storefront <ArrowUpRight size={17} /></Link></div>
    <div className="admin-metrics">
      <Link className="admin-panel admin-metric" to="/admin/products"><Package size={20} /><span>Catalog products</span><strong>{catalog.length}</strong><small>Browse products <ArrowUpRight size={14} /></small></Link>
      <Link className="admin-panel admin-metric" to="/admin/customers"><Users size={20} /><span>Registered customers</span><strong>{count.toLocaleString('en-IN')}</strong><small>View customers <ArrowUpRight size={14} /></small></Link>
    </div>
    <AdminStockAlerts orderRevision={orderRevision} onExpired={onExpired} />
    <StoreIntegrations />
  </>;
}

function Directory({ customers = false, onExpired, onCustomerCountChange }) {
  const { products: catalog, celebrityPhotos, loading: catalogLoading, error: catalogError, refresh } = useCatalog();
  const [notice, setNotice] = useState('');
  const { state } = useLocation();
  const [query, setQuery] = useState(() => customers ? state?.customerSearch ?? '' : '');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    if (!customers) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/admin/customers?' + new URLSearchParams({ q: query, page }), { signal: controller.signal });
        if (response.status === 401) return onExpired();
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) setResult(data);
      } catch {
        if (!controller.signal.aborted) setError('Could not load customers. Try searching again or reload this page.');
      }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [customers, query, page, onExpired, revision]);

  const galleryRows = category === 'Celebrities' ? celebrityPhotos.map(photo => ({
    id: 'portrait-' + photo.number, name: photo.caption || 'Celebrity portrait ' + photo.number,
    category: 'Celebrities', image: photo.thumbnail ?? photo.image, galleryPhoto: photo,
  })) : [];
  const filtered = [...catalog, ...galleryRows].filter(product => (!category || product.category === category) &&
    (product.name.toLowerCase().includes(query.trim().toLowerCase()) || String(product.id).includes(query.trim())));
  const productPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const currentPage = customers ? page : productPage;
  const rows = customers ? result?.rows ?? [] : filtered.slice((productPage - 1) * pageSize, productPage * pageSize);
  const total = customers ? result?.total ?? 0 : filtered.length;
  const title = customers ? 'Customers' : 'Products';
  const headers = customers ? ['ID', 'Name', 'Email', 'Phone', 'Birthdate'] : ['Product', 'Category', 'Price', 'Storefront'];
  function exportRows() {
    if (customers) {
      exportCsv('darja-customers-page-' + page + '.csv', [headers, ...rows.map(row => [row.id, row.name, row.email, row.contact_number, row.birthdate])]);
    } else {
      exportCsv('darja-products.csv', [headers, ...filtered.map(row => [row.name, row.category, row.salePrice || row.basePrice, row.galleryPhoto ? '/celebrities#' + row.id : '/product/' + row.id])]);
    }
  }

  return <>
    <div className="admin-directory-heading">
      <h1>{title}</h1>
      {customers && <AdminCustomerActions onExpired={onExpired} onChange={customer => {
        setQuery(''); setPage(1); setResult(null); setError('');
        setRevision(value => value + 1);
        onCustomerCountChange(1);
        setNotice(customer.name + ' was added.');
      }} />}
      {!customers && <div className="admin-product-actions">
        <AdminCelebrityMerch onExpired={onExpired} onAdded={merch => {
          setCategory('Celebrities'); setQuery(''); setPage(1);
          setNotice(merch.name + ' was published in the Celebrities merch section.');
        }} />
        {category === 'Celebrities' && <AdminCelebrityPhoto onExpired={onExpired} onAdded={photo => {
          setQuery(''); setPage(1); setNotice(photo.caption + ' was published in the celebrity gallery.');
        }} />}
        <AdminProductActions category={category} key={category} onExpired={onExpired}
        onPublished={product => { setQuery(''); setCategory(product.category); setPage(1); setNotice(product.name + ' is live on the storefront.'); }} />
      </div>}
    </div>
    {!customers && catalogError && <p role="alert">Could not refresh the storefront catalog. <button onClick={refresh}>Retry</button></p>}
    {notice && <p role="status" className="admin-product-notice">{notice}</p>}
    <section className="admin-panel admin-directory" aria-label={title}>
      <div className="admin-toolbar">
        <label className="admin-search"><Search size={17} /><input aria-label={'Search ' + title.toLowerCase()} placeholder={customers ? 'Search name, ID, email or phone' : 'Search product name or ID'} value={query}
          onChange={event => { setQuery(event.target.value); setPage(1); setResult(null); setError(''); }} /></label>
        {!customers && <select aria-label="Product category" value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}>
          <option value="">All categories</option>{productCategories.map(value => <option key={value}>{value}</option>)}
        </select>}
        <button type="button" disabled={!(customers ? rows.length : total)} onClick={exportRows}><ArrowDownToLine size={16} />{customers ? 'Export page CSV' : 'Export CSV'}</button>
      </div>
      {error && <p role="alert" className="admin-empty">{error}</p>}
      {!error && customers && !result && <p role="status" className="admin-empty">Loading customers…</p>}
      {(!customers || result) && <div className="admin-table-wrap admin-mobile-cards"><table role="table">
        <thead role="rowgroup"><tr role="row">{headers.map(header => <th key={header} scope="col" role="columnheader">{header}</th>)}<th scope="col" role="columnheader">Actions</th></tr></thead>
        <tbody role="rowgroup">{rows.map(row => customers
          ? <tr key={row.id} role="row"><td role="cell" data-label="ID">#{row.id}</td><td role="cell" data-label="Name">
            <Link to={'/admin/customers/' + row.id} state={{ customerSearch: query }}>
              {row.name || 'View customer'} <ArrowUpRight size={14} aria-hidden="true" />
            </Link></td><td role="cell" data-label="Email">{row.email || '—'}</td><td role="cell" data-label="Phone">{row.contact_number || '—'}</td><td role="cell" data-label="Birthdate">{row.birthdate?.match(/^\d{4}-\d{2}-\d{2}$/) ? row.birthdate.split('-').reverse().join('/') : 'Missing'}</td><td role="cell" data-label="Actions"><AdminCustomerActions customer={row} onExpired={onExpired} onChange={customer => {
            if (rows.length === 1 && page > 1) setPage(page - 1);
            setResult(null); setError('');
            setRevision(value => value + 1);
            onCustomerCountChange(-1);
            setNotice((customer.name || customer.email || 'Customer') + ' was removed.');
          }} /></td></tr>
          : <tr key={row.id} role="row"><td role="cell" data-label="Product"><div className="admin-product"><img src={row.image} loading="lazy" alt="" /><span>{row.name}<small>#{row.id}</small></span></div></td>
            <td role="cell" data-label="Category">{row.category}</td><td role="cell" data-label="Price">{row.galleryPhoto ? '—' : money.format(row.salePrice || row.basePrice)}</td>
            <td role="cell" data-label="Storefront"><Link to={row.galleryPhoto ? '/celebrities#' + row.id : '/product/' + row.id}>
              {row.galleryPhoto ? 'View gallery photo' : 'View product'} <ArrowUpRight size={14} />
            </Link></td>
            <td role="cell" data-label="Actions">{row.galleryPhoto ? <AdminCelebrityPhoto photo={row.galleryPhoto} onExpired={onExpired}
              onRemoved={() => { setPage(productPage); setNotice('Photo removed from the celebrity gallery.'); }} /> : <div className="admin-product-actions">
            <AdminProductEdit product={row} onExpired={onExpired} disabled={catalogLoading || catalogError}
              onSaved={product => {
                setNotice('Changes saved for ' + product.name + '.');
                if (category && category !== product.category) { setCategory(product.category); setPage(1); }
              }} />
            <AdminProductActions product={row} colorOnly onExpired={onExpired}
              disabled={catalogLoading || catalogError} onColorSaved={product => setNotice('Colour photo saved for ' + product.name + '.')} />
            <AdminProductActions product={row} onExpired={onExpired} disabled={catalogLoading || catalogError}
              onRemoved={product => { setPage(productPage); setNotice(product.name + ' was removed from the storefront.'); }} /></div>}</td></tr>)}
          {!rows.length && <tr role="row"><td role="cell" colSpan={headers.length + 1}>No results found.</td></tr>}
        </tbody>
      </table></div>}
      <footer className="admin-pagination">
        <span>{total ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, total)} of ${total}` : '0 results'}</span>
        <div>{[-1, 1].map(delta => <button key={delta} type="button" disabled={delta < 0 ? currentPage <= 1 : currentPage * pageSize >= total}
          onClick={() => { setPage(currentPage + delta); setResult(null); setError(''); }}>{delta < 0 ? 'Previous' : 'Next'}</button>)}</div>
      </footer>
    </section>
  </>;
}

export default function AdminDashboard() {
  const { pathname, search, hash } = useLocation();
  const [overview, setOverview] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [dark, setDark] = useState(() => {
    const theme = localStorage.getItem('darja-admin-theme');
    return theme ? theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [reload, setReload] = useState(0);
  const [orderRevision, setOrderRevision] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/overview', { signal: controller.signal })
      .then(async response => {
        if (response.status === 401) return setStatus('unauthorized');
        if (!response.ok) throw new Error();
        setOverview(await response.json());
        setStatus('ready');
      })
      .catch(error => { if (error.name !== 'AbortError') setStatus('error'); });
    return () => controller.abort();
  }, [reload]);

  const setUnauthorized = useCallback(() => {
    setOverview(null);
    setStatus('unauthorized');
  }, []);

  function toggleTheme() {
    localStorage.setItem('darja-admin-theme', dark ? 'light' : 'dark');
    setDark(!dark);
  }

  async function logout() {
    setError('');
    try {
      const response = await fetch('/api/admin/logout', { method: 'POST' });
      if (!response.ok && response.status !== 401) throw new Error();
      setOverview(null);
      setStatus('unauthorized');
    } catch {
      setError('Sign-out failed. Try again.');
    }
  }

  if (status === 'unauthorized') {
    return <Navigate to="/admin/login" replace state={{ from: { pathname, search, hash } }} />;
  }

  return <div className="darja-admin" data-theme={dark ? 'dark' : 'light'}>
    <aside className="darja-admin-sidebar" data-menu-open={menuOpen}
      onKeyDown={event => { if (event.key === 'Escape') setMenuOpen(false); }}>
      <Link to="/admin/dashboard" className="darja-admin-brand" onClick={() => setMenuOpen(false)}>
        <img src="/logo.jpg" alt="" width="42" height="42" />
        <span>Darja Fashion<small>Store admin</small></span>
      </Link>
      {status === 'ready' && <button type="button" className="darja-admin-menu" aria-expanded={menuOpen}
        aria-controls="darja-admin-navigation" onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? <X size={18} /> : <Menu size={18} />} Menu
      </button>}
      {status === 'ready' && <nav id="darja-admin-navigation" aria-label="Admin navigation">
        {modules.map(([path, label, Icon]) => <NavLink key={path} to={'/admin/' + path} onClick={() => setMenuOpen(false)}><Icon size={19} />{label}</NavLink>)}
      </nav>}
      <Link className="admin-store-link" to="/">View storefront <ArrowUpRight size={16} /></Link>
    </aside>
    <main className="darja-admin-main">
      <header className="darja-admin-bar">
        {status === 'ready' && <span>{overview.admin.name || overview.admin.email}</span>}
        <button type="button" onClick={toggleTheme} aria-label={dark ? 'Use light theme' : 'Use dark theme'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        {status === 'ready' && <button type="button" onClick={logout}><LogOut size={17} /> Sign out</button>}
      </header>
      <div className="darja-admin-content">
        {error && <p role="alert">{error}</p>}
        {status === 'loading' && <p role="status">Loading dashboard…</p>}
        {status === 'error' && <section className="admin-panel admin-integrations"><p role="alert">The dashboard couldn’t connect.</p><button type="button" onClick={() => { setStatus('loading'); setReload(reload + 1); }}>Retry</button></section>}
        {status === 'ready' && <OrderAlerts onExpired={setUnauthorized} onUpdate={setOrderRevision} />}
        {status === 'ready' && <Routes>
          <Route path="orders/:orderId?" element={<AdminOrders onExpired={setUnauthorized} revision={orderRevision} />} />
          <Route path="dashboard" element={<Overview count={overview.customerCount} orderRevision={orderRevision} onExpired={setUnauthorized} />} />
          <Route path="stock" element={<AdminStock onExpired={setUnauthorized} orderRevision={orderRevision} />} />
          <Route path="products" element={<Directory key="products" onExpired={setUnauthorized} />} />
          <Route path="customers" element={<Directory key="customers" customers onExpired={setUnauthorized}
            onCustomerCountChange={change => setOverview(previous => previous && ({
              ...previous, customerCount: Math.max(0, previous.customerCount + change),
            }))} />} />
          <Route path="customers/:customerId" element={<AdminCustomerProfile onExpired={setUnauthorized} />} />
          <Route path="abandoned-customers" element={<AdminAbandonedCustomers onExpired={setUnauthorized} />} />
          <Route path="settings" element={<><h1>Settings</h1><section className="admin-panel admin-integrations"><h2>Admin profile</h2><dl className="admin-profile"><dt>Name</dt><dd>{overview.admin.name || '—'}</dd><dt>Email</dt><dd>{overview.admin.email}</dd><dt>Role</dt><dd>{overview.admin.role.replaceAll('_', ' ')}</dd></dl><button type="button" onClick={toggleTheme}>Switch to {dark ? 'light' : 'dark'} theme</button></section></>} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>}
      </div>
    </main>
  </div>;

}
