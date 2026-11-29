import { todayInStore } from '../context/birthday';
import { useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

export default function AdminCustomerActions({ customer, onExpired, onChange }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const removing = Boolean(customer);
  const label = removing ? 'Remove customer' : 'Add customer';

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/customers' + (removing ? '/' + customer.id : ''), removing
        ? { method: 'DELETE' }
        : { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (response.status === 401) return onExpired();
      const data = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || 'Could not save the customer change. Reload and try again.');
      dialog.current.close();
      form.reset();
      onChange(removing ? customer : data);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className={removing ? 'admin-remove-action' : 'admin-primary-action'}
      aria-label={removing ? 'Remove ' + (customer.name || customer.email || ('customer #' + customer.id)) : undefined}
      onClick={() => { setError(''); dialog.current.showModal(); }}>
      {removing ? <><Trash2 size={16} /> Remove</> : <><Plus size={18} /> Add customer</>}
    </button>
    <dialog ref={dialog} className="admin-product-dialog" aria-label={label}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={submit}>
        <h2>{label}</h2>
        {removing ? <p>Remove <strong>{customer.name || customer.email || ('customer #' + customer.id)}</strong> from the active customer list? This disables sign-in for the account and preserves its order history.</p> :
          <div className="admin-product-fields">
            <label>First name<input name="firstName" required maxLength={80} autoComplete="off" /></label>
            <label>Last name (optional)<input name="lastName" maxLength={80} autoComplete="off" /></label>
            <label className="admin-field-wide">Email<input name="email" type="email" required maxLength={254} autoComplete="off" /></label>
            <label className="admin-field-wide">Phone (optional)<input name="phone" type="tel" maxLength={25} autoComplete="off" /></label>
            <label className="admin-field-wide">Birthdate (optional)<input name="birthdate" type="date" max={todayInStore()} /></label>
          </div>}
        {error && <p role="alert" className="admin-remove-action">{error}</p>}
        <div className="admin-dialog-actions">
          <button type="button" disabled={busy} onClick={() => dialog.current.close()}>Cancel</button>
          <button type="submit" disabled={busy} className="admin-primary-action">{busy ? 'Saving…' : label}</button>
        </div>
      </form>
    </dialog>
  </>;
}
