import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';
import { animateToCart } from '../components/cartAnimation';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const { hiddenIds, products } = useCatalog();
  
  // Use user email if available, otherwise 'guest'
  const storageKey = `darja_cart_${user ? user.email : 'guest'}`;

  const [savedItems, setCartItems] = useState([]);
  const activeProducts = new Map(products.map(product => [product.id, product]));
  const visibleItems = savedItems.filter(item => !hiddenIds.has(item.product.id));
  const cartItems = visibleItems.map(item => ({
    ...item, product: activeProducts.get(item.product.id) ?? item.product,
  }));
  const [loadedStorageKey, setLoadedStorageKey] = useState(null);
  const [cartMessage, setCartMessage] = useState(null);

  // Load cart items when user changes or on initial mount
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      setCartItems(Array.isArray(saved) ? saved : []);
    } catch (error) {
      console.error("Error reading cart from localStorage", error);
      setCartItems([]);
    }
    setLoadedStorageKey(storageKey);
  }, [storageKey]);

  // Sync to localStorage whenever cartItems changes
  useEffect(() => {
    if (loadedStorageKey === storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(savedItems));
    }
  }, [savedItems, loadedStorageKey, storageKey]);
  
  const addToCart = (product, quantity = 1, size = null, color = null, animationSource = {}) => {
    // In production, this would make an API call to the PHP backend
    // fetch('/api/cart', { method: 'POST', body: JSON.stringify({ product_id: product.id, quantity, size, color }) })
    
    setCartItems(prev => {
      const existing = prev.find(item => item.product.id === product.id && item.size === size && item.color === color);
      if (existing) {
        return prev.map(item => item === existing ? { ...item, quantity: item.quantity + quantity } : item);
      }
      return [...prev, { product, quantity, size, color }];
    });
    setCartMessage(previous => ({
      id: (previous?.id ?? 0) + 1,
      text: `${product.name.trim()} added to cart.`,
    }));
    animateToCart({ ...animationSource, fallbackImage: product.image });
  };

  const removeFromCart = (index) => {
    const item = visibleItems[index];
    setCartItems(prev => prev.filter(candidate => candidate !== item));
  };
  
  const updateQuantity = (index, quantity) => {
    const item = visibleItems[index];
    setCartItems(prev => prev.map(candidate => candidate === item ? { ...candidate, quantity } : candidate));
  };

  const cartTotal = cartItems.reduce((total, item) => total + ((item.product.salePrice || item.product.basePrice) * item.quantity), 0);

  return (
    <CartContext.Provider value={{ cartItems, addToCart, removeFromCart, updateQuantity, cartTotal, clearCart: () => setCartItems([]) }}>
      {children}
      <div className="cart-live-status" role="status" aria-atomic="true">
        {cartMessage && <span key={cartMessage.id}>{cartMessage.text}</span>}
      </div>
    </CartContext.Provider>
  );
};
