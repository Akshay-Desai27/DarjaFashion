import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from './ProductCard';
import '../styles/product-pagination.css';

const pageSize = 24;

export default function PagedProductGrid({ products }) {
  const [params, setParams] = useSearchParams();
  const grid = useRef(null);
  const pages = Math.max(1, Math.ceil(products.length / pageSize));
  const requested = Number(params.get('page'));
  const page = Number.isSafeInteger(requested) ? Math.min(Math.max(1, requested), pages) : 1;
  const start = (page - 1) * pageSize;
  if (!products.length) return null;

  function changePage(nextPage) {
    const next = new URLSearchParams(params);
    if (nextPage === 1) next.delete('page');
    else next.set('page', String(nextPage));
    setParams(next);
    grid.current.focus({ preventScroll: true });
    grid.current.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  return (
    <>
      <div className="grid grid-cols-3 catalog-grid paged-product-grid" ref={grid} tabIndex={-1}
        role="group" aria-label="Product results">
        {products.slice(start, start + pageSize).map(product => <ProductCard key={product.id} product={product} />)}
      </div>
      {pages > 1 && (
        <nav className="product-pagination" aria-label="Product pages">
          <button className="btn" type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
          <span role="status">Page {page} of {pages}</span>
          <button className="btn" type="button" disabled={page === pages} onClick={() => changePage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}
