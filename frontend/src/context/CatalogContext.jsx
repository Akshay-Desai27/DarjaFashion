import { newArrivalEndsAt } from '../utils/productBadges';
import { celebrities as bundledCelebrities } from '../data/celebrities';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { mockProducts } from '../data/adultsProducts';
import kidsProducts from '../data/kidsProducts.json';

const CatalogContext = createContext(null);
const bundledProducts = [...mockProducts, ...kidsProducts].map(product => ({
  ...product, thumbnail: '/products/thumbs/' + product.id + '.webp',
}));
const catalogChange = 'darja-catalog-change';

function applyProductEdit(product, edit) {
  if (!edit) return product;
  return {
    ...product, ...edit,
    ...(edit.image && { thumbnail: edit.thumbnail ?? edit.image }),
    ...(edit.image && product.variants && { variants: product.variants.map(variant => variant.image === product.image
      ? { ...variant, image: edit.image } : variant) }),
  };
}

export function CatalogProvider({ children }) {
  const [catalog, setCatalog] = useState({ products: bundledProducts, celebrityPhotos: bundledCelebrities, celebrityMerch: [], hiddenIds: new Set(), loading: true, error: false });
  const pending = useRef(null);
  const refreshed = useRef(0);
  const refresh = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    try {
      const response = await fetch('/api/catalog', { signal: controller.signal, cache: 'no-cache' });
      if (!response.ok) throw new Error('Catalog unavailable');
      const { products, hiddenIds, bundledColors = {}, productEdits = {}, celebrityPhotos = [], celebrityMerch = [], hiddenCelebrityPhotoIds = [] } = await response.json();
      const hidden = new Set(hiddenIds);
      const hiddenPortraits = new Set(hiddenCelebrityPhotoIds);
      const visibleProducts = [...products, ...bundledProducts.filter(item => !hidden.has(item.id)).map(item => bundledColors[item.id]
        ? { ...item, colorPhotos: bundledColors[item.id] } : item)].map(item => applyProductEdit(item, productEdits[item.id]));
      if (!controller.signal.aborted) {
        refreshed.current = Date.now();
        setCatalog({ products: visibleProducts, celebrityPhotos: [...celebrityPhotos, ...bundledCelebrities.filter(photo => !hiddenPortraits.has(String(photo.number)))], celebrityMerch, hiddenIds: hidden, loading: false, error: false });
      }
    } catch {
      if (!controller.signal.aborted) setCatalog(previous => ({ ...previous, loading: false, error: true }));
    }
  }, []);

  useEffect(() => {
    function onStorage(event) {
      if (event.key === catalogChange) refresh();
    }
    function onFocus() {
      if (Date.now() - refreshed.current >= 30_000) refresh();
    }
    refresh();
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    return () => {
      pending.current?.abort();
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  useEffect(() => {
    const now = Date.now();
    const nextExpiry = catalog.products.reduce((earliest, product) => {
      const expiry = newArrivalEndsAt(product);
      return expiry > now ? Math.min(earliest, expiry) : earliest;
    }, Infinity);
    if (!Number.isFinite(nextExpiry)) return;
    const timer = setTimeout(() => setCatalog(current => ({ ...current })), nextExpiry - now);
    return () => clearTimeout(timer);
  }, [catalog]);

  const applyChange = useCallback(({ added, addedMerch, removed, removedPortrait, edited }) => {
    setCatalog(previous => ({
      ...previous,
      celebrityMerch: addedMerch ? [addedMerch, ...previous.celebrityMerch.filter(item => item.id !== addedMerch.id)] :
        previous.celebrityMerch,
      celebrityPhotos: removedPortrait === undefined ? previous.celebrityPhotos :
        previous.celebrityPhotos.filter(photo => String(photo.number) !== String(removedPortrait)),
      hiddenIds: removed === undefined ? previous.hiddenIds : new Set([...previous.hiddenIds, removed]),
      products: added
        ? [added, ...previous.products.filter(item => item.id !== added.id)]
        : edited ? previous.products.map(item => item.id === edited.id ? applyProductEdit(item, edited.data) : item)
        : removed === undefined ? previous.products : previous.products.filter(item => item.id !== removed),
    }));
    try { localStorage.setItem(catalogChange, crypto.randomUUID()); } catch { /* focus refresh also checks the catalog */ }
    return refresh();
  }, [refresh]);

  const value = useMemo(() => ({ ...catalog, refresh, applyChange }), [catalog, refresh, applyChange]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
