import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import '../styles/bestseller-rack.css';

const rackDesigns = [
  { id: 1041, name: 'Aapli Yari', image: 'yari', shape: '21% 54%, 22% 42%, 25% 34%, 39% 29%, 44% 34%, 52% 35%, 58% 30%, 70% 34%, 75% 40%, 79% 54%, 70% 57%, 68% 51%, 67% 89%, 58% 93%, 44% 94%, 31% 90%, 30% 54%, 27% 57%' },
  { id: 1037, name: 'Dil Dosti', image: 'dosti', shape: '18% 50%, 24% 38%, 28% 31%, 41% 26%, 45% 29%, 53% 31%, 61% 26%, 74% 30%, 80% 35%, 86% 49%, 75% 52%, 72% 47%, 70% 75%, 64% 80%, 50% 83%, 38% 82%, 34% 76%, 30% 49%, 27% 53%' },
  { id: 1039, tone: 'dark', name: 'Traveling Cha Marg', image: 'travel', shape: '22% 56%, 24% 43%, 29% 35%, 42% 30%, 46% 34%, 53% 35%, 60% 30%, 70% 34%, 75% 41%, 78% 56%, 69% 59%, 66% 53%, 67% 89%, 55% 91%, 42% 91%, 31% 89%, 30% 54%, 27% 59%' },
  { id: 1058, name: 'Musafir', image: 'musafir', shape: '21% 55%, 23% 44%, 28% 35%, 40% 28%, 45% 33%, 54% 34%, 60% 29%, 71% 34%, 77% 42%, 80% 55%, 71% 58%, 68% 53%, 69% 88%, 58% 92%, 44% 94%, 29% 89%, 30% 54%, 27% 58%' },
  { id: 1047, name: 'Chaha Kahri', image: 'chai', shape: '22% 60%, 24% 49%, 27% 39%, 41% 31%, 45% 35%, 52% 36%, 59% 32%, 71% 36%, 76% 43%, 79% 58%, 70% 62%, 67% 56%, 69% 91%, 58% 94%, 44% 95%, 31% 91%, 31% 58%, 28% 63%' },
  { id: 1043, name: 'Bas Ka Bhava', image: 'bas-ka-bhava', shape: '12% 57%, 14% 46%, 20% 37%, 34% 30%, 43% 35%, 52% 36%, 61% 30%, 73% 34%, 79% 40%, 88% 57%, 77% 61%, 70% 54%, 70% 89%, 61% 92%, 49% 94%, 33% 92%, 28% 89%, 29% 54%, 24% 61%' },
  { id: 1044, name: 'Best Friends', image: 'best-friends', shape: '16% 57%, 20% 49%, 23% 39%, 38% 31%, 45% 36%, 53% 38%, 66% 33%, 76% 36%, 80% 44%, 85% 57%, 73% 61%, 70% 56%, 68% 85%, 56% 84%, 45% 83%, 30% 85%, 29% 55%, 27% 61%' },
  { id: 1048, name: 'Do Mastane', image: 'do-mastane', shape: '19% 52%, 23% 39%, 28% 31%, 40% 27%, 45% 31%, 54% 32%, 62% 27%, 73% 33%, 78% 40%, 83% 52%, 72% 55%, 69% 51%, 70% 82%, 59% 85%, 46% 85%, 30% 82%, 29% 50%, 25% 53%' },
  { id: 1050, name: 'Duniyadari', image: 'duniyadari', shape: '11% 58%, 14% 47%, 20% 37%, 33% 30%, 41% 34%, 50% 36%, 61% 30%, 73% 34%, 79% 41%, 87% 57%, 77% 61%, 70% 55%, 72% 85%, 64% 90%, 50% 92%, 34% 90%, 31% 86%, 30% 54%, 25% 61%' },
  { id: 1055, name: 'Khuli Manas', image: 'khuli-manas', shape: '14% 56%, 18% 44%, 22% 36%, 36% 29%, 43% 34%, 53% 36%, 61% 29%, 73% 33%, 80% 40%, 89% 55%, 79% 59%, 72% 54%, 74% 77%, 68% 85%, 57% 89%, 45% 89%, 34% 86%, 29% 81%, 30% 53%, 26% 58%' },
];

export default function BestSellerRack() {
  const { products } = useCatalog();
  const rack = rackDesigns.flatMap(item => {
    const product = products.find(product => product.id === item.id);
    return product ? [{ ...item, product }] : [];
  });
  return rack.length > 0 && <Rack key={rack.map(item => item.id).join(',')} rack={rack} />;
}

function Rack({ rack }) {
  const [selected, setSelected] = useState(() => Math.min(2, rack.length - 1));
  const [preview, setPreview] = useState(null);
  const active = preview ?? selected;
  const item = rack[active];
  const railViewport = useRef(null);

  useEffect(() => {
    const viewport = railViewport.current;
    const shirt = viewport.querySelectorAll('.darja-rack-item')[selected];
    const viewportBounds = viewport.getBoundingClientRect();
    const shirtBounds = shirt.getBoundingClientRect();
    if (shirtBounds.left < viewportBounds.left || shirtBounds.right > viewportBounds.right) {
      viewport.scrollLeft += shirtBounds.left + shirtBounds.width / 2 - viewportBounds.left - viewportBounds.width / 2;
    }
  }, [selected]);

  function choose(index) {
    setSelected(index);
    setPreview(null);
  }

  function step(direction) {
    choose((active + direction + rack.length) % rack.length);
  }

  return (
    <section className="darja-rack" aria-labelledby="home-rack-title">
      <div className="darja-wrap">
        <header className="darja-rack-title" data-reveal>
          <h2 className="darja-display" id="home-rack-title">Bestseller rack</h2>
          <p>Browse {rack.length} Darja tees. Pick one to turn it forward and see the print.</p>
        </header>
        <div className="darja-rack-display" data-reveal>
          <div className="darja-rack-viewport" ref={railViewport}>
            <div className="darja-rack-rail" role="group" aria-label="Choose a T-shirt" onPointerLeave={() => setPreview(null)}>
              {rack.map((tee, index) => (
                <button
                  key={tee.id}
                  className="darja-rack-item"
                  type="button"
                  aria-label={tee.name}
                  aria-pressed={selected === index}
                  data-front={active === index}
                  onPointerEnter={event => {
                    if (event.pointerType === 'mouse') setPreview(index);
                  }}
                  onClick={() => choose(index)}
                >
                  <span className="darja-rack-hook" aria-hidden="true" />
                  <span className="darja-rack-garment" aria-hidden="true">
                    <span className="darja-rack-hanger" />
                    <span className="darja-rack-fabric" data-tone={tee.tone} style={{ '--shirt-outline': `polygon(${tee.shape})` }}>
                      {[0, 1, 2, 3, 4, 5].map(depth => (
                        <span className="darja-rack-depth" key={depth} style={{ '--depth': depth }} />
                      ))}
                      <img className="darja-rack-face" src={`/home/rack/${tee.image}.webp`} alt="" loading="lazy" decoding="async" />
                      <span className="darja-rack-light" />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="darja-rack-details">
            <div className="darja-rack-controls" aria-label="Browse T-shirts">
              <button type="button" onClick={() => step(-1)} aria-label="Previous T-shirt"><ArrowLeft size={19} aria-hidden="true" /></button>
              <button type="button" onClick={() => step(1)} aria-label="Next T-shirt"><ArrowRight size={19} aria-hidden="true" /></button>
            </div>
            <div className="darja-rack-product" aria-live={preview === null ? 'polite' : 'off'}>
              <h3>{item.name}</h3>
              <span>₹{item.product.salePrice ?? item.product.basePrice}</span>
            </div>
            <Link className="darja-button darja-button-dark" to={`/product/${item.id}`}>View tee <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
