import { useCart } from '../context/CartContext';
import { useState } from 'react';

const Checkout = () => {
  const { cartItems, cartTotal } = useCart();
  const [loading, setLoading] = useState(false);
  
  const handleRazorpayPayment = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // 1. Call our PHP Backend to create Razorpay Order
      const response = await fetch('http://localhost:8000/api/checkout/razorpay/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cartItems })
      });
      const order = await response.json();
      
      if (!order.razorpay_order_id) throw new Error("Order creation failed");

      // 2. Initialize Razorpay Checkout
      const options = {
        key: order.key, // From backend
        amount: order.amount,
        currency: order.currency,
        name: "Darja Fashion",
        description: "Order Payment",
        order_id: order.razorpay_order_id,
        handler: async function (response) {
          // 3. Verify Payment on our Backend
          const verifyRes = await fetch('http://localhost:8000/api/checkout/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              db_order_id: order.db_order_id
            })
          });
          
          const verifyResult = await verifyRes.json();
          if (verifyResult.status === 'success') {
            alert('Payment Successful!');
            // Redirect to success page
          } else {
            alert('Payment Verification Failed');
          }
        },
        theme: { color: getComputedStyle(document.documentElement).getPropertyValue("--brand-red").trim() } // Primary Brand Color
      };
      
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error(error);
      alert('Error initiating checkout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section">
      <div className="container">
        <h1 className="section-title">Checkout</h1>
        <div className="grid grid-cols-2">
          <div className="checkout-form">
            <h3>Shipping Information</h3>
            <form onSubmit={handleRazorpayPayment}>
              {/* Form fields for address would go here */}
              <button type="submit" className="btn btn-primary" disabled={loading || cartItems.length === 0}>
                {loading ? 'Processing...' : `Pay ₹${cartTotal}`}
              </button>
            </form>
          </div>
          <div className="checkout-summary">
            <h3>Order Summary</h3>
            {/* Loop through cartItems to display summary */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
