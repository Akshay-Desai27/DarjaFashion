import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import ProductCard from '../components/ProductCard';
import '../styles/checkout.css';

export default function Wishlist() {
  const { wishlistItems } = useWishlist();
  const navigate = useNavigate();

  return <div className="checkout-glass">
    <div className="checkout-shell">
      <button type="button" className="checkout-back" onClick={() => navigate(-1)}><ArrowLeft size={18} /> Go back</button>
      <header className="checkout-heading"><h1>My Favorites</h1></header>
      {wishlistItems.length ? (
        <div className="checkout-favorites-grid">
          {wishlistItems.map(product => (
            <div key={product.id} className="checkout-panel checkout-favorite-card"><ProductCard product={product} /></div>
          ))}
        </div>
      ) : (
        <section className="checkout-panel checkout-empty">
          <img src="/empty_wishlist_family.jpg" alt="" className="checkout-empty-image" />
          <h2>Your wishlist is empty</h2>
          <Link to="/" className="checkout-primary">Continue shopping <ArrowRight size={18} /></Link>
        </section>
      )}
    </div>
  </div>;
}
