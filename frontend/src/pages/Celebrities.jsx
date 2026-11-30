import { bestSellersFirst } from '../utils/productBadges';
import { useCatalog } from '../context/CatalogContext';
import PagedProductGrid from '../components/PagedProductGrid';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import CelebrityPortrait from '../components/CelebrityPortrait';
import RjSumitMerch from '../components/RjSumitMerch';
import { featuredCelebrities as featuredPortraits } from '../data/celebrities';
import '../styles/collection.css';
import '../styles/celebrities.css';

export default function Celebrities() {
  const { products: catalog, celebrityPhotos: celebrities, celebrityMerch } = useCatalog();
  const featuredCelebrities = featuredPortraits.filter(photo => celebrities.some(entry => entry.number === photo.number));
  const products = catalog.filter(product => product.category === 'Celebrities');
  const gallery = useRef(null);
  const dialog = useRef(null);
  const galleryHeading = useRef(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Celebrities | Darja Fashion';
    const description = document.createElement('meta');
    description.name = 'description';
    description.content = `Discover RJ Sumit Merch and the Kolhapur Slangs collection, then explore Darja Fashion’s ${celebrities.length}-portrait celebrity gallery.`;
    document.head.append(description);

    if (!window.IntersectionObserver) {
      return () => {
        document.title = previousTitle;
        description.remove();
      };
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('celebrity-card-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    gallery.current.querySelectorAll('li').forEach(card => observer.observe(card));

    return () => {
      observer.disconnect();
      document.title = previousTitle;
      description.remove();
    };
  }, [celebrities]);

  useEffect(() => {
    if (window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [celebrities.length]);

  useEffect(() => {
    const { hash } = window.location;
    if (hash.startsWith('#merch-')) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [celebrityMerch]);

  function openProfile(profile) {
    flushSync(() => setSelected(profile));
    dialog.current.showModal();
  }

  function moveProfile(direction) {
    setSelected(profile => celebrities[celebrities.findIndex(item => item.number === profile.number) + direction] ?? profile);
  }

  function jumpToGallery(event) {
    event.preventDefault();
    galleryHeading.current.focus({ preventScroll: true });
    galleryHeading.current.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <div className="collection-page celebrity-page">
      <div className="celebrity-gallery-backdrop" aria-hidden="true">
        <div className="celebrity-gallery-light" />
      </div>
      <section className="celebrity-hero" aria-labelledby="celebrity-title">
        <div className="collection-wrap celebrity-intro">
          <div className="celebrity-hero-portraits" aria-hidden="true">
            {featuredCelebrities.map(({ number, thumbnail }) => (
              <img key={number} src={thumbnail} alt="" />
            ))}
          </div>
          <div>
            <p className="celebrity-kicker">Darja Fashion</p>
            <h1 id="celebrity-title">Celebrity<br /><em>Showcase</em></h1>
          </div>
          <a className="celebrity-jump" href="#celebrity-gallery" onClick={jumpToGallery}>
            Explore the gallery <ArrowDown size={17} aria-hidden="true" />
          </a>
        </div>
      </section>

      <RjSumitMerch />

      {celebrityMerch.map(({ id, name, cover, video }) => (
        <section className="sumit-media celebrity-merch" id={'merch-' + id} key={id} aria-labelledby={'merch-title-' + id}>
          <div className="container celebrity-merch-layout">
            <h2 id={'merch-title-' + id}>{name}</h2>
            <video controls playsInline preload="none" poster={cover ?? undefined} aria-labelledby={'merch-title-' + id}>
              <source src={video} type="video/mp4" />
              <a href={video}>Open the merch video</a>
            </video>
          </div>
        </section>
      ))}

      {products.length > 0 && (
        <section className="container celebrity-gallery" aria-labelledby="celebrity-products">
          <header className="celebrity-gallery-header"><h2 id="celebrity-products">Shop celebrity tees</h2></header>
          <PagedProductGrid products={bestSellersFirst(products)} />
        </section>
      )}

      <section className="container celebrity-gallery" aria-labelledby="celebrity-gallery">
        <header className="celebrity-gallery-header">
          <h2 id="celebrity-gallery" tabIndex={-1} ref={galleryHeading}>The portrait gallery</h2>
          <span>{celebrities.length} entries</span>
        </header>
        <ol className="grid grid-cols-3 catalog-grid celebrity-grid" ref={gallery}>
          {celebrities.map(profile => (
            <li key={profile.number} id={'portrait-' + profile.number}>
              <button className="collection-tile celebrity-card" onClick={() => openProfile(profile)} aria-label={`View photo: ${profile.caption}`} aria-haspopup="dialog">
                <CelebrityPortrait profile={profile} />
                <span className="celebrity-card-label">
                  <span className="celebrity-caption" dir="auto">{profile.caption}</span>
                  <span className="collection-arrow"><ArrowUpRight size={18} aria-hidden="true" /></span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <dialog
        className="celebrity-dialog"
        ref={dialog}
        aria-labelledby="celebrity-profile-title"
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}
      >
        {selected && (
          <div className="celebrity-dialog-inner">
            <button className="celebrity-close" aria-label="Close portrait" onClick={() => dialog.current.close()}>
              <X size={20} />
            </button>
            <CelebrityPortrait profile={selected} eager />
            <div className="celebrity-profile">
              <h2 id="celebrity-profile-title" className="celebrity-caption" dir="auto" aria-live="polite">{selected.caption}</h2>
              {selected.category && <p>{selected.category}</p>}
              {selected.description && <p>{selected.description}</p>}
              <button className="celebrity-buy" type="button" disabled>Buy Now</button>
              <div className="celebrity-profile-nav">
                <button aria-label="Previous portrait" disabled={selected.number === celebrities[0]?.number} onClick={() => moveProfile(-1)}><ArrowLeft size={18} /></button>
                <button aria-label="Next portrait" disabled={selected.number === celebrities.at(-1)?.number} onClick={() => moveProfile(1)}><ArrowRight size={18} /></button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
