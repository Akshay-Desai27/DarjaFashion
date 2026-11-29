import { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { readImage } from './AdminProductActions';

export default function AdminCelebrityPhoto({ photo, onExpired, onAdded, onRemoved }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { applyChange } = useCatalog();
  const label = photo ? 'Remove photo' : 'Add celebrity photo';

  async function upload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError('');
    try {
      const endpoint = '/api/admin/products/celebrity-photos';
      const response = photo
        ? await fetch(endpoint + '/' + encodeURIComponent(photo.number), { method: 'DELETE' })
        : await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caption: fields.get('caption'), imageData: await readImage(fields.get('image')) }),
        });
      if (response.status === 401) return onExpired();
      const data = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok || (!photo && !data)) throw new Error(data?.message || (photo ? 'Could not remove the photo.' : 'Could not upload the photo.'));
      dialog.current.close();
      form.reset();
      if (photo) {
        void applyChange({ removedPortrait: photo.number });
        onRemoved(photo);
      } else {
        await applyChange({});
        onAdded(data);
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className={photo ? 'admin-remove-action' : undefined}
      aria-label={photo ? 'Remove photo: ' + (photo.caption || photo.number) : undefined}
      onClick={() => { setError(''); dialog.current.showModal(); }}>
      {photo ? <Trash2 size={17} /> : <ImagePlus size={17} />} {label}
    </button>
    <dialog ref={dialog} className="admin-product-dialog" aria-label={label}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={upload}>
        <h2>{label}</h2>
        {photo ? <p>Remove <strong>{photo.caption || ('portrait #' + photo.number)}</strong> from the Celebrity Showcase?</p> : <div className="admin-product-fields">
          <label className="admin-field-wide">Caption<input name="caption" required maxLength={150} /></label>
          <label className="admin-field-wide">Photo<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required />
            <small>JPEG, PNG or WebP, up to 3 MB</small></label>
        </div>}
        {error && <p role="alert">{error}</p>}
        <div className="admin-dialog-actions">
          <button type="button" disabled={busy} onClick={() => dialog.current.close()}>Cancel</button>
          <button type="submit" className="admin-primary-action" disabled={busy}>{busy ? 'Saving…' : photo ? 'Remove photo' : 'Publish photo'}</button>
        </div>
      </form>
    </dialog>
  </>;
}
