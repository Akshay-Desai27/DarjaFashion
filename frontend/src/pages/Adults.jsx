import CollectionPrints from '../components/CollectionPrints';
import { useCatalog } from '../context/CatalogContext';
import '../styles/collection.css';

const Adults = () => {
  const products = useCatalog().products.filter(product => product.category === 'Adults');
  return (
    <section className="collection-page adults-collection" aria-labelledby="adults-title">
      <div className="adults-collection-backdrop" aria-hidden="true" />
      <div className="container">
        <header className="adults-collection-header">
          <div>
            <h1 id="adults-title">Adults / Unisex</h1>
            <p className="adults-collection-quote" lang="mr">पुणे तिथे काय उणे!</p>
          </div>
        </header>
        <CollectionPrints category="Adults" products={products} />
      </div>
    </section>
  );
};

export default Adults;
