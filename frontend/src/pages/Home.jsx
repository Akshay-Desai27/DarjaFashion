import { bestSellersFirst, getProductBadges } from '../utils/productBadges';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import BestSellerRack from '../components/BestSellerRack';
import { useCatalog } from '../context/CatalogContext';
import kidsProducts from '../data/kidsProducts.json';
import { featuredCelebrities as featuredPortraits } from '../data/celebrities';
import '../styles/home.css';

const collections = [
  { to: '/adults', title: 'Adults / Unisex', image: '/home/adults-road-trip.webp', style: 'adults' },
  { to: '/kids', title: 'Kids Collection', image: kidsProducts[0].image, style: 'kids' },
];

const everydayTees = [
  { id: 1041, title: 'For the friend group', name: 'Aapli Yari' },
  { id: 1047, title: 'For the chai break', name: 'Chaha Kahri' },
  { id: 1058, title: 'For the road trip', name: 'Musafir' },
];

const slides = [
  [1, 'अस्त व्यस्त खाऊनपिऊन मस्त', '#853918'],
  [3, 'माझं मी बघिन', '#9a2723'],
  [5, 'खात्या पित्या घरचे!!', '#732621'],
  [6, 'निवांत', '#6f3829'],
  [7, 'भेटूया चहाला', '#865021'],
  [8, 'औषध', '#7a2425'],
  [9, 'आपला ATTITUDE घरीच ठेवायचा', '#642222'],
].map(([number, tagline, tint]) => ({ tagline, tint, image: `/home/illustrated/slide-${number}.webp` }));

export default function Home() {
  const { products, celebrityPhotos: celebrities } = useCatalog();
  const featuredCelebrities = featuredPortraits.filter(photo => celebrities.some(entry => entry.number === photo.number));
  const featuredProducts = bestSellersFirst(products.filter(product =>
    product.badge === 'best-seller' || [1037, 1039, 1, 2].includes(product.id))).slice(0, 8);
  const newProducts = products.filter(product => (typeof product.id === 'string' || product.badge === 'new') && getProductBadges(product).includes('new')).slice(0, 4);
  const availablePicks = everydayTees.flatMap(pick => {
    const product = products.find(item => item.id === pick.id);
    return product ? [{ ...pick, image: product.image }] : [];
  });
  const page = useRef(null);
  const [motionPaused, setMotionPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [activeIndex, setActiveIndex] = useState(0);
  const slide = slides[activeIndex];

  useEffect(() => {
    const next = new Image();
    next.src = slides[(activeIndex + 1) % slides.length].image;
    if (motionPaused) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((activeIndex + 1) % slides.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, motionPaused]);

  function changeSlide(offset) {
    setActiveIndex(index => (index + offset + slides.length) % slides.length);
  }

  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('darja-in-view');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    page.current.querySelectorAll('[data-reveal]').forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [products]);

  return (
    <div className="darja-home" ref={page} data-motion={motionPaused ? 'paused' : 'on'}>
      <div className="darja-scroll-progress" aria-hidden="true" />
      <section className="darja-hero darja-carousel" aria-labelledby="home-title" aria-roledescription="carousel" style={{ '--slide-tint': slide.tint }}>
        <div className="darja-wrap darja-carousel-layout">
          <div className="darja-carousel-copy">
            <div className="darja-carousel-brand">
              <img className="darja-carousel-logo" src="/home/carousel-logo.webp" alt="Darja Fashion" width="72" height="76" />
              <p>Marathi graphic tees</p>
            </div>
            <h1 id="home-title" className="darja-carousel-tagline" lang="mr" aria-live={motionPaused ? 'polite' : 'off'}>
              {slides.map(({ tagline }) => <span className="darja-tagline-measure" key={tagline} aria-hidden="true">{tagline}</span>)}
              <span className="darja-tagline-current" key={slide.tagline}>{slide.tagline}</span>
            </h1>
            <div className="darja-actions">
              <Link to="/adults" className="darja-button darja-button-primary">Shop Adults <ArrowUpRight size={18} aria-hidden="true" /></Link>
              <Link to="/kids" className="darja-button darja-button-outline">Shop Kids <ArrowUpRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="darja-carousel-photo">
            <img key={slide.image} src={slide.image} alt={`Marathi graphic tee: ${slide.tagline}`} fetchPriority={activeIndex === 0 ? 'high' : 'auto'} />
          </div>
          <div className="darja-hero-bottom">
            <a className="darja-scroll" href="#home-collections"><ArrowDown size={16} aria-hidden="true" /> Explore the collections</a>
            <div className="darja-carousel-controls">
              <button className="darja-motion" type="button" onClick={() => changeSlide(-1)} aria-label="Previous slide"><ArrowLeft size={17} aria-hidden="true" /></button>
              <span aria-label={`Slide ${activeIndex + 1} of ${slides.length}`}>{activeIndex + 1} / {slides.length}</span>
              <button className="darja-motion" type="button" onClick={() => changeSlide(1)} aria-label="Next slide"><ArrowRight size={17} aria-hidden="true" /></button>
              <button className="darja-motion" type="button" onClick={() => setMotionPaused(value => !value)} aria-label={motionPaused ? 'Play carousel' : 'Pause carousel'}>
                {motionPaused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="home-collections" className="darja-collections" aria-labelledby="home-collections-title">
        <div className="darja-wrap">
          <h2 className="darja-display" id="home-collections-title" data-reveal>Shop the collections</h2>
          <div className="darja-collection-grid">
            {collections.map((collection, index) => (
              <Link to={collection.to} key={collection.to} className={`darja-collection-tile darja-collection-${collection.style}`} data-reveal style={{ '--reveal-delay': `${index * 130}ms` }}>
                <img src={collection.image} alt="" loading="lazy" decoding="async" />
                <span className="darja-collection-label">
                  <span>{collection.title}</span><span className="darja-round-arrow"><ArrowUpRight size={23} aria-hidden="true" /></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <BestSellerRack />

      {newProducts.length > 0 && (
        <section className="darja-featured" aria-labelledby="home-new-title">
          <div className="darja-wrap">
            <h2 id="home-new-title" className="darja-display" data-reveal>New arrivals</h2>
            <div className="darja-product-grid">
              {newProducts.map(product => <div key={product.id} data-reveal><ProductCard product={product} /></div>)}
            </div>
          </div>
        </section>
      )}

      {featuredProducts.length > 0 && <section className="darja-featured" aria-labelledby="home-featured-title">
        <div className="darja-wrap">
          <h2 id="home-featured-title" className="darja-display" data-reveal>Featured tees</h2>
          <div className="darja-product-grid">
            {featuredProducts.map((product, index) => (
              <div key={product.id} data-reveal style={{ '--reveal-delay': `${index * 65}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>}

      {availablePicks.length > 0 && <section className="darja-everyday" aria-labelledby="home-everyday-title">
        <div className="darja-wrap">
          <h2 id="home-everyday-title" className="darja-display" data-reveal>Made for Marathi moments.</h2>
          <div className="darja-everyday-grid">
            {availablePicks.map((pick, index) => (
              <Link
                key={pick.id}
                to={`/product/${pick.id}`}
                className="darja-everyday-card"
                data-reveal
                style={{ '--reveal-delay': `${index * 95}ms` }}
              >
                <div className="darja-everyday-photo">
                  <img src={pick.image} alt="" loading="lazy" decoding="async" />
                </div>
                <div className="darja-everyday-label">
                  <div><h3>{pick.title}</h3><p>{pick.name}</p></div>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>}

      <section className="darja-portraits" aria-labelledby="home-portraits-title">
        <div className="darja-wrap darja-portrait-layout">
          <div className="darja-portrait-copy" data-reveal>
            <h2 id="home-portraits-title" className="darja-display">Celebrity<br /> Showcase</h2>
            <p>Explore {celebrities.length} portraits in the Darja gallery.</p>
            <Link className="darja-button darja-button-primary" to="/celebrities">View the gallery <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          <div className="darja-portrait-strip">
            {featuredCelebrities.map(({ number, thumbnail, caption }, index) => (
              <img key={number} src={thumbnail} loading="lazy" decoding="async" alt={caption} data-reveal style={{ '--reveal-delay': `${index * 95}ms` }} />
            ))}
          </div>
        </div>
      </section>

      <section className="darja-story" aria-labelledby="home-story-title">
        <div className="darja-wrap darja-story-layout">
          <div className="darja-story-photos" data-reveal>
            <img src="/about/kirti-jadhav.webp" alt="Kirti Jadhav" loading="lazy" decoding="async" />
            <img src="/about/shubham-gaikwad-beige.webp" alt="Shubham Gaikwad" loading="lazy" decoding="async" />
          </div>
          <div className="darja-story-copy" data-reveal>
            <p className="darja-story-eyebrow">The Darja story</p>
            <h2 id="home-story-title" className="darja-display">The people behind Darja</h2>
            <p>Kirti Jadhav and Shubham Gaikwad started Darja in 2022. Their graphic tees bring Marathi expressions into everyday wear.</p>
            <Link className="darja-button darja-button-dark" to="/about">Meet the founders <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="darja-wrap darja-recognition" data-reveal>
          <h3>Darja on screen</h3>
          <ul aria-label="TV appearances">
            <li>Bigg Boss Marathi</li>
            <li>Zee Marathi</li>
            <li>Star Pravah</li>
          </ul>
        </div>
      </section>

      <section className="darja-closing" aria-labelledby="home-closing-title">
        <div className="darja-wrap" data-reveal>
          <h2 id="home-closing-title" className="darja-display">A tee for every mood.</h2>
          <div className="darja-actions">
            <Link to="/adults" className="darja-button darja-button-dark">Shop Adults <ArrowUpRight size={18} aria-hidden="true" /></Link>
            <Link to="/kids" className="darja-button darja-button-light">Shop Kids <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
