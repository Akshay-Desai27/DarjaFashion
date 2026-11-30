import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';

import AdminProductClassification from './AdminProductClassification';

export function readImage(file) {
  if (!file?.size || file.size > 3 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG or WebP photo up to 3 MB for each colour.');
  }
  return readUpload(file);
}

export function readUpload(file) {
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('The file could not be read. Choose it again.'));
    reader.readAsDataURL(file);
  });
}

export default function AdminProductActions({ product, category, onExpired, onPublished, onRemoved, disabled, colorOnly = false, onColorSaved }) {
  const dialog = useRef(null);
  const { applyChange } = useCatalog();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [extraRows, setExtraRows] = useState([]);
  const [classificationRevision, setClassificationRevision] = useState(0);
  const removing = Boolean(product) && !colorOnly;
  const label = colorOnly ? 'Add colour photo' : removing ? 'Remove product' : 'Add product';

  useEffect(() => {
    const element = dialog.current;
    return () => { if (element?.open) element.close(); };
  }, []);

  function open() {
    setError('');
    dialog.current.showModal();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      let options = { method: 'DELETE' };
      if (!removing) {
        const fields = new FormData(form);
        const { image, ...values } = Object.fromEntries(fields);
        for (const id of extraRows) {
          delete values['color-' + id];
          delete values['image-' + id];
        }
        const extraColors = await Promise.all(extraRows.map(async id => ({
          color: fields.get('color-' + id),
          imageData: await readImage(fields.get('image-' + id)),
        })));
        options = { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...values, imageData: await readImage(image), extraColors }) };
      }
      const path = colorOnly ? '/' + product.id + '/colors' : removing ? '/' + product.id : '';
      const response = await fetch('/api/admin/products' + path, options);
      if (response.status === 401) return onExpired();
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || 'Could not save the change. Try again.');
      }
      if (removing) {
        dialog.current.close();
        void applyChange({ removed: product.id });
        onRemoved(product);
      } else if (colorOnly) {
        dialog.current.close();
        form.reset();
        void applyChange({});
        onColorSaved(product);
      } else {
        const added = await response.json();
        dialog.current.close();
        form.reset();
        setExtraRows([]);
        setClassificationRevision(value => value + 1);
        void applyChange({ added });
        onPublished(added);
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className={removing ? 'admin-remove-action' : colorOnly ? undefined : 'admin-primary-action'} onClick={open}
      disabled={disabled} aria-label={product ? label + ' for ' + product.name : undefined}>
      {removing ? <><Trash2 size={16} /> Remove</> : <><Plus size={18} /> {label}</>}
    </button>
    <dialog className="admin-product-dialog" ref={dialog} aria-label={label}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={submit}>
        <h2>{removing ? 'Remove product?' : label}</h2>
        {removing ? <p><strong>{product.name}</strong> will be removed from the storefront.</p> : colorOnly ?
          <div className="admin-product-fields">
            <p className="admin-field-wide">{product.name}</p>
            <label>Colour<input name="color" required maxLength={40} placeholder="Navy blue" /></label>
            <label>Photo<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
          </div> :
          <div className="admin-product-fields">
            <label className="admin-field-wide">Product name<input name="name" required maxLength={150} /></label>
            <AdminProductClassification key={classificationRevision} initialCategory={category ?? ''} />
            <label>Primary colour<input name="color" required maxLength={40} placeholder="Black" /></label>
            <label>Price (₹)<input name="price" type="number" min=".01" max="9999999.99" step=".01" required /></label>
            <label>Sale price (₹, optional)<input name="salePrice" type="number" min=".01" max="9999999.99" step=".01" /></label>
            <label className="admin-field-wide">Sizes, separated by commas<input name="sizes" required maxLength={300} placeholder="S, M, L, XL" /></label>
            <label className="admin-field-wide">Primary colour photo<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required /><small>JPEG, PNG or WebP, up to 3 MB</small></label>
            {extraRows.map((id, index) => <fieldset key={id} className="admin-field-wide admin-product-fields admin-colour-row">
              <legend>Additional colour {index + 1}</legend>
              <label>Colour<input name={'color-' + id} required maxLength={40} placeholder="Navy blue" /></label>
              <label>Photo<input name={'image-' + id} type="file" accept="image/png,image/jpeg,image/webp" required /></label>
              <button type="button" disabled={busy} onClick={() => setExtraRows(rows => rows.filter(row => row !== id))}>Remove colour row</button>
            </fieldset>)}
            <button type="button" className="admin-field-wide" disabled={busy || extraRows.length >= 9}
              onClick={() => setExtraRows(rows => [...rows, crypto.randomUUID()])}><Plus size={16} /> Add another colour photo</button>
            <label className="admin-field-wide">Description (optional)<textarea name="description" rows={3} maxLength={2000} /></label>
          </div>}
        {error && <p role="alert" className="admin-remove-action">{error}</p>}
        <div className="admin-dialog-actions">
          <button type="button" onClick={() => dialog.current.close()} disabled={busy}>Cancel</button>
          <button type="submit" className="admin-primary-action" disabled={busy}>
            {busy ? 'Saving…' : removing ? 'Remove product' : colorOnly ? 'Save colour photo' : 'Publish product'}
          </button>
        </div>
      </form>
    </dialog>
  </>;
}
