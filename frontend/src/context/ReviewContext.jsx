import React, { createContext, useContext, useState, useEffect } from 'react';

const ReviewContext = createContext();

export const useReviews = () => useContext(ReviewContext);

export const ReviewProvider = ({ children }) => {
  const [reviews, setReviews] = useState(() => {
    try {
      const item = localStorage.getItem('darja_reviews');
      return item ? JSON.parse(item) : [];
    } catch (error) {
      console.error("Error reading reviews from localStorage", error);
      return [];
    }
  });

  // Sync to localStorage whenever reviews change
  useEffect(() => {
    localStorage.setItem('darja_reviews', JSON.stringify(reviews));
  }, [reviews]);

  const addReview = (productId, rating, comment, userName = 'Guest User') => {
    const newReview = {
      id: Date.now().toString(),
      productId,
      rating,
      comment,
      userName,
      date: new Date().toISOString()
    };
    
    setReviews(prev => [newReview, ...prev]);
  };

  const getReviewsForProduct = (productId) => {
    return reviews.filter(review => review.productId.toString() === productId.toString());
  };

  const getAverageRating = (productId) => {
    const productReviews = getReviewsForProduct(productId);
    if (productReviews.length === 0) return { average: 0, count: 0 };
    
    const total = productReviews.reduce((sum, review) => sum + review.rating, 0);
    const average = (total / productReviews.length).toFixed(1);
    
    return {
      average: parseFloat(average),
      count: productReviews.length
    };
  };

  return (
    <ReviewContext.Provider value={{ reviews, addReview, getReviewsForProduct, getAverageRating }}>
      {children}
    </ReviewContext.Provider>
  );
};
