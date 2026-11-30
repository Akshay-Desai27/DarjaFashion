import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { readImage, readUpload } from './AdminProductActions';

export default function AdminCelebrityMerch({ onExpired, onAdded }) {
  const dialog = useRef(null);
  const upload = useRef(null);
  const { applyChange } = useCatalog();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function publish(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = fields.get('name').trim();
    const video = form.elements.video.files[0];
    const cover = form.elements.cover.files[0];
    if (!name || !video?.size || video.size > 24 * 1024 * 1024 || !/\.mp4$/i.test(video.name)) {
      setError('Enter a name and choose one MP4 video up to 24 MB.');
      return;
    }

    if (upload.current.name !== name || upload.current.video !== video || upload.current.cover !== cover) {
      upload.current = { id: crypto.randomUUID(), name, video, cover };
    }

    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/products/merch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: upload.current.id, name, videoData: await readUpload(video),
          ...(cover?.size && { coverData: await readImage(cover) }),
        }),
      });
      if (response.status === 401) return onExpired();
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.message || 'Could not publish the merch collection. Try again.');
      dialog.current.close();
      form.reset();
      upload.current = null;
      void applyChange({ addedMerch: data });
      onAdded(data);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="admin-primary-action" onClick={() => {
      upload.current = {};
      setError('');
      dialog.current.querySelector('form').reset();
      dialog.current.showModal();
    }}><Plus size={18} /> Add merch</button>
    <dialog className="admin-product-dialog admin-merch-dialog" ref={dialog} aria-label="Add merch"
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={publish}>
        <h2>Add merch</h2>
        <fieldset className="admin-product-fields" disabled={busy}>
          <label className="admin-field-wide">Collection name<input name="name" maxLength={120} required /></label>
          <label className="admin-field-wide">Merch video<input name="video" type="file" accept=".mp4,video/mp4" required />
            <small>One MP4 video, up to 24 MB</small>
          </label>
          <label className="admin-field-wide">Cover photo (optional)
            <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
        </fieldset>
        {error && <p role="alert" className="admin-remove-action">{error}</p>}
        <div className="admin-dialog-actions">
          <button type="button" onClick={() => dialog.current.close()} disabled={busy}>Cancel</button>
          <button type="submit" className="admin-primary-action" disabled={busy}>{busy ? 'Publishing…' : 'Publish merch'}</button>
        </div>
      </form>
    </dialog>
  </>;
}
