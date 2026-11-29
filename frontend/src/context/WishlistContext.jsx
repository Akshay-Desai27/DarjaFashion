import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';

const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const { hiddenIds, products } = useCatalog();
  
  const getStorageKey = () => `darja_wishlist_${user ? user.email : 'guest'}`;

  const [savedItems, setWishlistItems] = useState([]);
  const activeProducts = new Map(products.map(product => [product.id, product]));
  const wishlistItems = savedItems.filter(item => !hiddenIds.has(item.id)).map(item => activeProducts.get(item.id) ?? item);

  useEffect(() => {
    try {
      const key = getStorageKey();
      const item = localStorage.getItem(key);
      setWishlistItems(item ? JSON.parse(item) : []);
    } catch (error) {
      console.error("Error reading wishlist from localStorage", error);
      setWishlistItems([]);
    }
  }, [user]);

  // Sync to localStorage whenever wishlistItems changes
  useEffect(() => {
    if (savedItems !== null) {
      localStorage.setItem(getStorageKey(), JSON.stringify(savedItems));
    }
  }, [savedItems, user]);

  const addToWishlist = (product) => {
    setWishlistItems(prev => {
      // Don't add duplicate products to wishlist
      if (prev.find(item => item.id === product.id)) {
        return prev;
      }
      return [...prev, product];
    });
  };

  const removeFromWishlist = (productId) => {
    setWishlistItems(prev => prev.filter(item => item.id !== productId));
  };

  const toggleWishlist = (product) => {
    setWishlistItems(prev => {
      const exists = prev.find(item => item.id === product.id);
      if (exists) {
        return prev.filter(item => item.id !== product.id);
      } else {
        return [...prev, product];
      }
    });
  };

  const isInWishlist = (productId) => {
    return wishlistItems.some(item => item.id === productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlistItems, addToWishlist, removeFromWishlist, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};
