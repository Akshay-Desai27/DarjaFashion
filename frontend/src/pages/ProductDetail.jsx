import '../styles/product-stock.css';
import { getProductColors, getProductColorPreview } from '../data/productColors';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CircleAlert, Heart, Package, ShoppingCart, Star } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useReviews } from '../context/ReviewContext';

const ProductDetail = () => {
  const { id } = useParams();
  const [colorSelection, setColorSelection] = useState(null);
  const [sizeSelection, setSizeSelection] = useState(null);
  const [sizeErrorFor, setSizeErrorFor] = useState(null);
  const selectedSize = sizeSelection?.id === id ? sizeSelection.size : '';
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const productImage = useRef(null);
  const [addedVariant, setAddedVariant] = useState(null);
  
  // Scroll to top when product changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);
  
  const { addToCart, cartItems } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addReview, getReviewsForProduct, getAverageRating } = useReviews();
  
  const { products: allProducts, loading, error, refresh } = useCatalog();
  const product = allProducts.find(p => p.id.toString() === id);
  
  const [stock, setStock] = useState(null);
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    let timer;
    let checking = false;
    async function checkStock() {
      if (checking) return;
      checking = true;
      clearTimeout(timer);
      try {
        const response = await fetch('/api/stock/' + encodeURIComponent(id), { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) setStock({ id, data });
      } catch {
        if (!controller.signal.aborted) setStock({ id, error: true });
      } finally {
        checking = false;
        if (!controller.signal.aborted) timer = setTimeout(checkStock, 15000);
      }
    }
    window.addEventListener('focus', checkStock);
    checkStock();
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener('focus', checkStock);
    };
  }, [id]);

  const productReviews = getReviewsForProduct(id);
  const { average, count } = getAverageRating(id);

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) return alert("Please enter a comment");
    
    // Attempt to get user from AuthContext or localStorage if it exists, otherwise use Guest
    const savedUser = localStorage.getItem('darja_user');
    const userName = savedUser ? JSON.parse(savedUser).name : 'Guest User';
    
    addReview(id, rating, comment, userName);
    setComment('');
    setRating(5);
    alert("Review submitted successfully!");
  };

  if (!product && loading) return <p role="status" className="section">Loading product…</p>;
  if (!product && error) return <div className="section"><p>Could not load the product.</p><button onClick={refresh}>Retry</button></div>;
  if (!product) {
    return (
      <div className="section" style={{ minHeight: '60vh', textAlign: 'center', padding: '60px 0' }}>
        <h2>Product Not Found</h2>
        <p>Sorry, the product you are looking for does not exist or has been removed.</p>
        <Link to="/adults" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Back to Shop</Link>
      </div>
    );
  }

  const colors = getProductColors(product);
  const defaultColor = product.variants?.find(variant => variant.image === product.image)?.color ?? colors[0].name;
  const selectedColor = colorSelection?.id === id ? colorSelection.name : defaultColor;
  const preview = getProductColorPreview(product, selectedColor);
  const currentStock = stock?.id === id ? stock : null;
  const stockByColor = currentStock?.data?.quantities[selectedColor];
  const allSizes = product.sizes ?? ['XS-36', 'S-38', 'M-40', 'L-42', 'XL-44', '2XL-44'];
  const selectedQuantity = stockByColor?.[selectedSize];
  const outOfStock = (selectedSize && selectedQuantity === 0) || (stockByColor && allSizes.every(size => stockByColor[size] === 0));
  const inCart = cartItems.filter(item => item.product.id === product.id && item.size === selectedSize && item.color === selectedColor)
    .reduce((sum, item) => sum + item.quantity, 0);
  const atLimit = selectedQuantity > 0 && inCart >= selectedQuantity;
  const lowStock = selectedQuantity > 0 && selectedQuantity <= 5;
  const stockHighlight = outOfStock ? 'sold-out' : atLimit ? 'cart-limit' : lowStock ? 'low' : null;
  const unitLabel = selectedQuantity === 1 ? 'piece' : 'pieces';



  return (
    <div className="section product-detail-page">
      <div className="container" style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Breadcrumb */}
        <div style={{ marginBottom: '20px', fontSize: '14px', color: '#666' }}>
          <Link to="/" style={{ color: '#666', textDecoration: 'none' }}>Home</Link> / 
          <Link to={'/' + product.category.toLowerCase()} style={{ color: '#666', textDecoration: 'none' }}> {product.category} </Link> /
          <span style={{ color: '#333', fontWeight: '500' }}> {product.name}</span>
        </div>

        <div className="product-detail-layout">
          
          {/* Left Column - Image */}
          <div style={{ 
            backgroundColor: preview.backgroundColor || '#f4f4f4', 
            borderRadius: '8px', 
            overflow: 'hidden', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center' 
          }}>
            <img
              ref={productImage}
              src={preview.image}
              alt={product.name} 
              style={{ width: '100%', height: 'auto', objectFit: 'cover', mixBlendMode: 'multiply' }} 
            />
          </div>

          {/* Right Column - Details */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h1 style={{ fontSize: '32px', fontWeight: '800', marginBottom: '10px', color: '#222' }}>{product.name}</h1>
            
            {/* Reviews */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', color: count > 0 ? '#FFD700' : '#ddd' }}>
                {[1, 2, 3, 4, 5].map(star => (
                  <Star key={star} size={18} fill={star <= Math.round(average) ? "currentColor" : "none"} />
                ))}
              </div>
              <span style={{ fontSize: '14px', color: '#666', marginLeft: '5px' }}>
                {count > 0 ? `${average} / 5 (${count} Reviews)` : "No reviews yet"}
              </span>
            </div>

            {/* Price */}
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '30px' }}>
              {product.salePrice ? (
                <>
                  ₹{product.salePrice}
                  <span style={{ fontSize: '18px', color: '#999', textDecoration: 'line-through', marginLeft: '10px', fontWeight: 'normal' }}>₹{product.basePrice}</span>
                </>
              ) : (
                <span>₹{product.basePrice}</span>
              )}
            </div>

            {/* Colors */}
            <div style={{ marginBottom: '25px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px' }}>Available Colors</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
                {colors.map(color => (
                  <button
                    className="product-color-swatch"
                    key={color.name}
                    type="button"
                    aria-pressed={selectedColor === color.name}
                    onClick={() => setColorSelection({ id, name: color.name })}
                    style={{
                      borderRadius: '50%',
                      backgroundColor: color.hex,
                      border: selectedColor === color.name ? '3px solid var(--primary)' : '1px solid #ddd',
                      outline: selectedColor === color.name ? '2px solid white' : 'none',
                      outlineOffset: '-3px',
                      cursor: 'pointer',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
                    }}
                    aria-label={`Select ${color.name} color`}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div style={{ marginBottom: '30px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px' }}>Select Size</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {allSizes.map(size => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={selectedSize === size}
                    className={stockByColor?.[size] === 0 ? 'product-size-button product-size-sold-out' : 'product-size-button'}
                    onClick={() => {
                      setSizeSelection({ id, size });
                      setSizeErrorFor(null);
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '4px',
                      backgroundColor: selectedSize === size ? 'var(--text-dark)' : 'white',
                      color: selectedSize === size ? 'white' : 'var(--text-dark)',
                      border: selectedSize === size ? '1px solid var(--text-dark)' : '1px solid #ddd',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '14px',
                      transition: 'all 0.2s'
                    }}
                  >
                    {size}{stockByColor?.[size] === 0 && ' · Out of stock'}
                  </button>
                ))}
              </div>
              <div role="status" aria-live="polite" aria-atomic="true">
                {stockHighlight && <div key={`${stockHighlight}:${selectedColor}:${selectedSize}:${selectedQuantity}`}
                  className="product-stock-pop" data-status={stockHighlight}>
                  <span className="product-stock-pop-icon">
                    {outOfStock ? <CircleAlert size={20} aria-hidden="true" /> :
                      atLimit ? <ShoppingCart size={19} aria-hidden="true" /> : <Package size={20} aria-hidden="true" />}
                  </span>
                  <div>
                    <strong>{outOfStock ? 'Out of stock' : atLimit ? 'All available pieces are in your cart' : `Only ${selectedQuantity} ${unitLabel} left`}</strong>
                    <p>{selectedColor}{selectedSize ? ` · ${selectedSize}` : ' · All sizes'}
                      {outOfStock ? ' — Try another colour or size.' : atLimit ? ` — ${selectedQuantity} ${unitLabel} available, all in your cart.` : ''}
                    </p>
                  </div>
                  {atLimit && <Link to="/cart">View cart</Link>}
                </div>}
              </div>
              {currentStock?.error && <p role="status">Couldn’t check stock. Retrying…</p>}
              {sizeErrorFor === id && (
                <p role="alert" style={{ color: 'var(--primary)', marginTop: '10px' }}>
                  Please select a size.
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="product-detail-actions">
              <button 
                type="button"
                disabled={!currentStock?.data || Boolean(outOfStock) || atLimit}
                onClick={event => {
                  if (!selectedSize) {
                    setSizeErrorFor(id);
                    return;
                  }
                  addToCart(product, 1, selectedSize, selectedColor, {
                    image: productImage.current,
                    previewImage: preview.image,
                    origin: event.currentTarget,
                  });
                  setAddedVariant({ id, size: selectedSize, color: selectedColor });
                }}
                style={{ 
                  flex: 1, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '10px',
                  padding: '15px 20px', 
                  backgroundColor: 'var(--primary)', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px', 
                  fontSize: '16px', 
                  fontWeight: 'bold', 
                  cursor: 'pointer',
                  transition: 'background-color 0.3s'
                }}
              >
                <ShoppingCart size={20} />
                {outOfStock ? 'Out of stock' : atLimit ? 'Stock limit reached' :
                  !currentStock?.data ? 'Checking stock…' :
                  addedVariant?.id === id && addedVariant.size === selectedSize && addedVariant.color === selectedColor
                    ? 'Add Another' : 'Add to Cart'}
              </button>

              <button 
                onClick={() => toggleWishlist(product)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  padding: '15px', 
                  backgroundColor: isInWishlist(product.id) ? '#fff5f5' : '#fff', 
                  color: isInWishlist(product.id) ? '#ff4757' : 'var(--primary)', 
                  border: isInWishlist(product.id) ? '2px solid #ff4757' : '2px solid var(--primary)', 
                  borderRadius: '8px', 
                  cursor: 'pointer',
                  transition: 'all 0.3s'
                }}
                title={isInWishlist(product.id) ? "Remove from Favorites" : "Add to Favorites"}
              >
                <Heart size={24} fill={isInWishlist(product.id) ? '#ff4757' : 'none'} />
              </button>
            </div>
            
            {/* Additional details could go here */}
            <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid #eee' }}>
              <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px' }}>Product Details</h4>
              {product.sizes ? <p>{product.description || 'See available sizes and color above.'}</p> : <ul style={{ paddingLeft: '20px', color: '#555', lineHeight: '1.6', fontSize: '14px' }}>
                <li>100% Premium Cotton</li>
                <li>Classic Fit</li>
                <li>Machine wash cold</li>
                <li>Made in India</li>
              </ul>}
            </div>

          </div>
        </div>

        {/* Reviews Section */}
        <div className="product-detail-reviews">
          <h3 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '30px', borderBottom: '2px solid #eee', paddingBottom: '10px' }}>Customer Reviews</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
            
            {/* Write a Review */}
            <div>
              <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Write a Review</h4>
              <form onSubmit={handleReviewSubmit}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Rating</label>
                  <div style={{ display: 'flex', gap: '5px', color: '#FFD700' }}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: star <= rating ? '#FFD700' : '#ddd' }}
                      >
                        <Star size={28} fill={star <= rating ? "currentColor" : "none"} />
                      </button>
                    ))}
                  </div>
                </div>
                
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Your Comment</label>
                  <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did you like or dislike?"
                    style={{ width: '100%', padding: '15px', border: '1px solid #ddd', borderRadius: '8px', minHeight: '120px', fontFamily: 'inherit', resize: 'vertical' }}
                    required
                  />
                </div>
                
                <button 
                  type="submit"
                  style={{ padding: '12px 24px', backgroundColor: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Submit Review
                </button>
              </form>
            </div>

            {/* Display Reviews */}
            <div>
              <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>Existing Reviews ({count})</h4>
              {productReviews.length === 0 ? (
                <p style={{ color: 'var(--text-light)', fontStyle: 'italic' }}>Be the first to review this product!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxHeight: '400px', overflowY: 'auto', paddingRight: '10px' }}>
                  {productReviews.map(review => (
                    <div key={review.id} style={{ border: '1px solid #eee', padding: '20px', borderRadius: '8px', backgroundColor: '#fafafa' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <span style={{ fontWeight: 'bold' }}>{review.userName}</span>
                        <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>
                          {new Date(review.date).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={{ display: 'flex', color: '#FFD700', marginBottom: '10px' }}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star key={star} size={14} fill={star <= review.rating ? "currentColor" : "none"} />
                        ))}
                      </div>
                      <p style={{ color: '#444', lineHeight: '1.5', fontSize: '14px' }}>{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
          </div>
        </div>

      </div>
    </div>
  );
};

export default ProductDetail;
