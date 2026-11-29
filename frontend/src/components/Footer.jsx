import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { NavLink, Link } from 'react-router-dom';
import '../styles/footer.css';

const footerGroups = [
  {
    title: 'Explore',
    links: [
      ['Adults / Unisex', '/adults'],
      ['Kids Collection', '/kids'],
      ['Celebrity Showcase', '/celebrities'],
      ['About Us', '/about'],
    ],
  },
  {
    title: 'Your account',
    links: [
      ['Account', '/account'],
      ['Wishlist', '/wishlist'],
      ['Shopping cart', '/cart'],
    ],
  },
];

export default function Footer() {
  function backToTop() {
    document.getElementById('site-header').focus({ preventScroll: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer-main">
          <div className="site-footer-brand">
            <Link to="/" className="site-footer-logo" aria-label="Darja Fashion home">
              <img src="/logo.jpg" alt="" width="68" height="68" loading="lazy" />
            </Link>
            <div>
              <p className="site-footer-brand-name">Darja Fashion</p>
              <p className="site-footer-description">Marathi graphic tees for grown-ups and little ones.</p>
            </div>
          </div>
          <nav className="site-footer-nav" aria-label="Footer navigation">
            {footerGroups.map(group => (
              <div key={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {group.links.map(([label, path]) => (
                    <li key={path}>
                      <NavLink to={path}>
                        {label}<ArrowUpRight size={14} aria-hidden="true" />
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="site-footer-bottom">
          <small>© {new Date().getFullYear()} Darja Fashion</small>
          <button type="button" className="site-footer-top" onClick={backToTop}>
            Back to top <ArrowUp size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
