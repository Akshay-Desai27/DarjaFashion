import { lazy, Suspense } from 'react';
import { CatalogProvider } from './context/CatalogContext';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import Kids from './pages/Kids';
import ProductSearch from './pages/ProductSearch';
import Adults from './pages/Adults';
import Celebrities from './pages/Celebrities';
import About from './pages/About';
import Login from './pages/Login';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import AddressDetails from './pages/AddressDetails';
import Payment from './pages/Payment';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ReviewProvider } from './context/ReviewContext';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));

function App() {
  return (
    <CatalogProvider>
    <AuthProvider>
      <ReviewProvider>
        <CartProvider>
        <WishlistProvider>
          <Router>
            <Routes>
              <Route path="/admin/login" element={<Suspense fallback={<p role="status">Loading admin sign-in…</p>}><AdminLogin /></Suspense>} />
              <Route path="/admin/*" element={<Suspense fallback={<p role="status">Loading dashboard…</p>}><AdminDashboard /></Suspense>} />
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Home />} />
                {/* We will add more routes here later */}
                <Route path="kids" element={<Kids />} />
                <Route path="search" element={<ProductSearch />} />
                <Route path="adults" element={<Adults />} />
                <Route path="celebrities" element={<Celebrities />} />
                <Route path="about" element={<About />} />
                <Route path="account" element={<Login />} />
                <Route path="product/:id" element={<ProductDetail />} />
                <Route path="cart" element={<Cart />} />
                <Route path="wishlist" element={<Wishlist />} />
                <Route path="checkout" element={<AddressDetails />} />
                <Route path="payment" element={<Payment />} />
                
                {/* Catch-all 404 route to prevent white screen */}
                <Route path="*" element={
                  <div className="section" style={{ minHeight: '60vh', padding: '40px 0', textAlign: 'center' }}>
                    <div className="container">
                      <h2 className="section-title">404 - Page Not Found</h2>
                      <p>The page you are looking for does not exist.</p>
                    </div>
                  </div>
                } />
              </Route>
            </Routes>
          </Router>
        </WishlistProvider>
      </CartProvider>
      </ReviewProvider>
    </AuthProvider>
    </CatalogProvider>
  );
}

export default App;
