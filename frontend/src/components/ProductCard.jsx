import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { getProductBadges, productBadgeLabels } from '../utils/productBadges';
import { useReviews } from '../context/ReviewContext';

const ProductCard = ({ product }) => {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { getAverageRating } = useReviews();
  const { average, count } = getAverageRating(product.id);

  return (
    <div className="product-card">
      <Link to={`/product/${product.id}`} className="product-card-link">
        <div className="product-image">
          <img src={product.thumbnail ?? product.image} alt={product.name} loading="lazy" decoding="async" />
          <div className="product-badges">
            {getProductBadges(product).map(badge => <span key={badge} className={'badge-tag badge-' + badge}>
              {productBadgeLabels[badge]}
            </span>)}
          </div>
        </div>
        <div className="product-info">
          <div className="product-category">{product.category}</div>
          <h3 className="product-title">{product.name}</h3>

          {/* Star Rating display on card */}
          {count > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginBottom: '8px' }}>
              <Star size={12} fill="#FFD700" color="#FFD700" />
              <span style={{ fontSize: '12px', color: '#666', fontWeight: 'bold' }}>{average}</span>
              <span style={{ fontSize: '12px', color: '#999' }}>({count})</span>
            </div>
          )}

          <div className="product-price">
            {product.salePrice ? (
              <>
                <span className="price-current">₹{product.salePrice}</span>
                <span className="price-old">₹{product.basePrice}</span>
              </>
            ) : (
              <span className="price-current">₹{product.basePrice}</span>
            )}
          </div>
        </div>
      </Link>
      <button
        className="wishlist-btn"
        aria-label={isInWishlist(product.id) ? "Remove from wishlist" : "Add to wishlist"}
        type="button"
        aria-pressed={isInWishlist(product.id)}
        onClick={() => toggleWishlist(product)}
        style={{
          color: isInWishlist(product.id) ? '#ff4757' : 'var(--text-dark)'
        }}
      >
        <Heart size={20} fill={isInWishlist(product.id) ? '#ff4757' : 'none'} />
      </button>
    </div>
  );
};

export default ProductCard;
