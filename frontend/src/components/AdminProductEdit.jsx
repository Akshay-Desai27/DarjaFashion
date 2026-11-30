import { productBadgeLabels } from '../utils/productBadges';
import { useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { readImage } from './AdminProductActions';
import AdminProductClassification from './AdminProductClassification';

const defaultSizes = ['XS-36', 'S-38', 'M-40', 'L-42', 'XL-44', '2XL-44'];

export default function AdminProductEdit({ product, disabled, onExpired, onSaved }) {
  const dialog = useRef(null);
  const { applyChange } = useCatalog();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [classificationRevision, setClassificationRevision] = useState(0);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const { image, ...fields } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (image.size) fields.imageData = await readImage(image);
      const response = await fetch('/api/admin/products/' + encodeURIComponent(product.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });
      if (response.status === 401) return onExpired();
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.message || 'Could not save the product. Try again.');
      dialog.current.close();
      void applyChange({ edited: { id: product.id, data } });
      onSaved(data);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" disabled={disabled} aria-label={'Edit ' + product.name} onClick={() => {
      setError('');
      dialog.current.querySelector('form').reset();
      setClassificationRevision(value => value + 1);
      dialog.current.showModal();
    }}><Pencil size={16} /> Edit</button>
    <dialog ref={dialog} className="admin-product-dialog" aria-label="Edit product"
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={submit}>
        <h2>Edit product</h2>
        <fieldset className="admin-product-fields" disabled={busy} style={{ border: 0, padding: 0, minWidth: 0 }}>
          <label className="admin-field-wide">Product name<input name="name" defaultValue={product.name} required maxLength={150} /></label>
          <AdminProductClassification key={classificationRevision} initialCategory={product.category} product={product} />
          <label>Price (₹)<input name="price" type="number" min=".01" max="9999999.99" step=".01" defaultValue={product.basePrice} required /></label>
          <label>Sale price (₹, optional)<input name="salePrice" type="number" min=".01" max="9999999.99" step=".01" defaultValue={product.salePrice ?? ''} /></label>
          <label className="admin-field-wide">Sizes, separated by commas<input name="sizes" defaultValue={(product.sizes ?? defaultSizes).join(', ')} required maxLength={440} /></label>
          <label className="admin-field-wide">Storefront badge<select name="badge" defaultValue={product.badge ?? 'auto'}>
            <option value="auto">Automatic</option>
            {Object.entries(productBadgeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="none">No badge</option>
          </select></label>
          <div className="admin-product admin-field-wide"><img src={product.image} alt="" /><span>Current product photo</span></div>
          <label className="admin-field-wide">Replace product photo<input name="image" type="file" accept="image/png,image/jpeg,image/webp" /><small>JPEG, PNG or WebP, up to 3 MB</small></label>
          <label className="admin-field-wide">Description (optional)<textarea name="description" rows={3} maxLength={2000} defaultValue={product.description ?? ''} /></label>
        </fieldset>
        {error && <p role="alert" className="admin-remove-action">{error}</p>}
        <div className="admin-dialog-actions">
          <button type="button" onClick={() => dialog.current.close()} disabled={busy}>Cancel</button>
          <button type="submit" className="admin-primary-action" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </dialog>
  </>;
}
