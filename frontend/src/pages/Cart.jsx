import '../styles/checkout.css';
import { formatAmount } from '../data/formatAmount';
import { getProductColorPreview } from '../data/productColors';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import '../styles/cart.css';

const Cart = () => {
  const { cartItems, removeFromCart, updateQuantity, cartTotal } = useCart();
  const { addToWishlist } = useWishlist();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleMoveToWishlist = (item, index) => {
    addToWishlist(item.product);
    removeFromCart(index);
  };

  if (cartItems.length === 0) {
    return <div className="checkout-glass"><div className="checkout-shell">
      <button type="button" className="checkout-back" onClick={() => navigate(-1)}><ArrowLeft size={18} /> Go back</button>
      <header className="checkout-heading"><h1>Shopping cart</h1></header>
      <section className="checkout-panel checkout-empty">
        <img src="/empty_cart.jpg" alt="" className="checkout-empty-image" />
        <h2>Your cart is empty</h2>
        <Link to="/" className="checkout-primary">Continue shopping <ArrowRight size={18} /></Link>
      </section>
    </div></div>;
  }

  return (
    <div className="checkout-glass">
      <div className="checkout-shell">
        <button type="button" className="checkout-back" onClick={() => navigate(-1)}><ArrowLeft size={18} /> Go back</button>
        <header className="checkout-heading"><h1>Shopping cart</h1></header>

        <div className="cart-layout">
          
          {/* LEFT COLUMN: Cart Items */}
          <div className="cart-items">
            {/* Header row (optional, like in reference) */}
            <div className="checkout-panel cart-items-header">
              <span style={{ fontWeight: 'bold' }}>{cartItems.length} ITEM(S) SELECTED</span>
              <span style={{ fontWeight: 'bold' }}>(₹{cartTotal})</span>
            </div>

            {/* Item List */}
            {cartItems.map((item, index) => {
              const preview = getProductColorPreview(item.product, item.color);
              return (
                <div key={`${item.product.id}-${item.size}-${item.color}`} className="cart-item checkout-panel">
                  <div className="cart-item-photo" style={{ backgroundColor: preview.backgroundColor }}>
                    <img 
                      src={preview.image} 
                      alt={item.product.name} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px', mixBlendMode: preview.backgroundColor ? 'multiply' : undefined }}
                    />
                  </div>
                
                  <div className="cart-item-details">
                    <div className="cart-item-heading">
                      <div>
                        <h3 style={{ fontSize: '18px', marginBottom: '5px' }}>{item.product.name}</h3>
                        <p style={{ color: 'var(--text-light)', fontSize: '14px', marginBottom: '15px' }}>{item.product.category || 'T-Shirts'}{item.color && <> · Colour: {item.color}</>}</p>
                      </div>
                      <div className="cart-item-price">
                        <p style={{ fontWeight: 'bold', fontSize: '18px' }}>₹{item.product.salePrice || item.product.basePrice}</p>
                        {item.product.salePrice && (
                           <p style={{ textDecoration: 'line-through', color: 'var(--text-light)', fontSize: '14px' }}>₹{item.product.basePrice}</p>
                        )}
                      </div>
                    </div>
                  
                    <div className="cart-item-options">
                      <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ddd', borderRadius: '4px', padding: '5px 10px' }}>
                        <span style={{ fontSize: '14px', marginRight: '5px', color: 'var(--text-light)' }}>Size:</span>
                        <select 
                          style={{ border: 'none', background: 'transparent', fontWeight: 'bold', minHeight: '32px' }}
                          aria-label="Size"
                          defaultValue={item.size || ''}
                        >
                          <option value="" disabled>Choose size</option>
                          <option value="XS-36">XS-36</option>
                          <option value="S-38">S-38</option>
                          <option value="M-40">M-40</option>
                          <option value="L-42">L-42</option>
                          <option value="XL-44">XL-44</option>
                          <option value="2XL-44">2XL-44</option>
                        </select>
                      </div>
                    
                      <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ddd', borderRadius: '4px', padding: '5px 10px' }}>
                        <span style={{ fontSize: '14px', marginRight: '5px', color: 'var(--text-light)' }}>Qty:</span>
                        <select 
                          style={{ border: 'none', background: 'transparent', fontWeight: 'bold', minHeight: '32px' }}
                          aria-label="Quantity"
                          value={item.quantity}
                          onChange={(e) => updateQuantity(index, parseInt(e.target.value))}
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                            <option key={num} value={num}>{num}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  
                    <div className="cart-item-actions">
                      <button 
                        onClick={() => removeFromCart(index)}
                        style={{ 
                          padding: '10px', 
                          background: 'white', 
                          border: '1px solid #ddd', 
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          color: 'var(--text-dark)'
                        }}
                      >
                        REMOVE
                      </button>
                      <button 
                        onClick={() => handleMoveToWishlist(item, index)}
                        style={{ 
                          padding: '10px', 
                          background: 'white', 
                          border: '1px solid #ddd', 
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          color: 'var(--text-dark)'
                        }}
                      >
                        MOVE TO WISHLIST
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT COLUMN: Billing Details */}
          <section className="cart-billing checkout-panel" aria-labelledby="cart-billing-heading">
              <h3 id="cart-billing-heading" style={{ fontSize: '16px', color: 'var(--text-light)', borderBottom: '1px solid #eee', paddingBottom: '15px', marginBottom: '15px' }}>
                BILLING DETAILS
              </h3>
              
              <div className="cart-billing-row" style={{ marginBottom: '15px', color: 'var(--text-light)' }}>
                <span>Cart Total (Incl. of all taxes)</span>
                <span>{formatAmount(cartTotal)}</span>
              </div>
              
              <div className="cart-billing-row" style={{ marginBottom: '20px', color: 'var(--text-light)' }}>
                <span>Shipping Charges</span>
                <span style={{ color: '#27ae60', fontWeight: 'bold' }}>Free</span>
              </div>
              
              <div className="cart-billing-row" style={{ borderTop: '1px dashed #ddd', paddingTop: '15px', marginBottom: '20px', fontWeight: 'bold', fontSize: '18px' }}>
                <span>Total Amount <span style={{fontSize: '12px', fontWeight: 'normal', color: 'var(--text-light)'}}>(Incl. of GST)</span></span>
                <span>{formatAmount(cartTotal)}</span>
              </div>
              
              <button 
                onClick={() => {
                  if (cartItems.length === 0) {
                    return alert("Your cart is empty!");
                  }
                  if (!user) {
                    setShowLoginModal(true);
                  } else {
                    navigate('/checkout');
                  }
                }}
                className="checkout-primary">
                PLACE ORDER
              </button>
          </section>

        </div>
      </div>
      
      {/* Custom Login Modal */}
      {showLoginModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white', padding: '30px', borderRadius: '8px',
            maxWidth: '400px', width: '90%', textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
          }}>
            <h3 style={{ fontSize: '20px', marginBottom: '15px' }}>Login Required</h3>
            <p style={{ color: '#555', marginBottom: '25px', lineHeight: '1.5' }}>
              Please login first to proceed to payment.
            </p>
            <div className="cart-login-actions">
              <button 
                onClick={() => setShowLoginModal(false)}
                style={{ padding: '10px 20px', border: '1px solid #ddd', background: 'white', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', color: '#555' }}
              >
                Close
              </button>
              <button 
                onClick={() => {
                  setShowLoginModal(false);
                  navigate('/account');
                }}
                style={{ padding: '10px 20px', border: 'none', background: 'var(--primary)', color: 'white', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Go to Login Page
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Cart;
