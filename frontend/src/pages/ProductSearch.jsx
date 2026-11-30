import { useSearchParams } from 'react-router-dom';
import PagedProductGrid from '../components/PagedProductGrid';
import { useCatalog } from '../context/CatalogContext';

function searchText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

export default function ProductSearch() {
  const [params] = useSearchParams();
  const { products, loading, error, refresh } = useCatalog();
  const query = params.get('q')?.trim() ?? '';
  const normalized = searchText(query);
  const terms = normalized ? normalized.split(' ') : [];
  const matches = terms.length ? products.filter(product => {
    const text = searchText([product.name, product.category, product.description].join(' '));
    return terms.every(term => text.includes(term));
  }) : [];

  let message = 'Enter a product name or category to search.';
  if (query) {
    if (loading && !matches.length) message = 'Searching products…';
    else if (error && !matches.length) message = 'Could not load the full catalog. Try again.';
    else if (!matches.length) message = 'No products found. Try a different name or category.';
    else message = `${matches.length} ${matches.length === 1 ? 'product' : 'products'} found`;
  }

  return (
    <section className="section product-search" aria-labelledby="product-search-title">
      <div className="container">
        <h1 id="product-search-title" className="section-title">
          {query ? `Results for “${query}”` : 'Search products'}
        </h1>
        <p role="status">{message}</p>
        {error && query && !matches.length && <button type="button" className="btn" onClick={refresh}>Retry</button>}
        <PagedProductGrid products={matches} />
      </div>
    </section>
  );
}
