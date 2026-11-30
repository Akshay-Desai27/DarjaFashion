import CollectionPrints from '../components/CollectionPrints';
import { useCatalog } from '../context/CatalogContext';
import '../styles/kids.css';

const Kids = () => {
  const products = useCatalog().products.filter(product => product.category === 'Kids');

  return (
    <section className="kids-collection" aria-labelledby="kids-title">
      <div className="kids-collection-backdrop" aria-hidden="true" />
      <div className="container">
        <header className="kids-collection-heading">
          <span className="kids-doodle kids-doodle-spark" aria-hidden="true" />
          <h1 id="kids-title"><span>Kids</span> Collection</h1>
          <span className="kids-doodle kids-doodle-ring" aria-hidden="true" />
        </header>
        <CollectionPrints category="Kids" products={products} />
      </div>
    </section>
  );
};

export default Kids;
