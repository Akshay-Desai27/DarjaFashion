import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, User, Search, Mic, Baby, Shirt, Star, Info, MessageCircleMore, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

const focusButton = (button) => button?.focus();

const Header = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const focusSearch = useRef(false);
  const searching = location.pathname === '/search';
  const [isListening, setIsListening] = useState(false);
  const { cartItems } = useCart();
  const cartQuantity = cartItems.reduce((total, item) => total + item.quantity, 0);
  const { wishlistItems } = useWishlist();

  const searchProducts = (value) => {
    const query = value.trim();
    if (!query) return;
    const returnTo = searching ? location.state?.returnTo :
      { pathname: location.pathname, search: location.search, hash: location.hash };
    navigate(
      { pathname: '/search', search: new URLSearchParams({ q: query }).toString() },
      { state: { returnTo } },
    );
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    if (searching) navigate(location.state?.returnTo ?? '/', { replace: true });
  };

  const openSearch = () => {
    focusSearch.current = true;
    setSearchOpen(true);
  };

  const handleVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Sorry, your browser doesn't support free voice search.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearchQuery(transcript);
      searchProducts(transcript);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  return (
    <header id="site-header" className="header" tabIndex={-1}>
      
      <div className="header-main">
        <div className="container header-container" data-search={searchOpen === null ? 'default' : searchOpen ? 'open' : 'closed'}>
          <div className="header-left">
            <Link to="/" className="logo" aria-label="Darja Fashion home">
              <img src="/logo.jpg" alt="" width="40" height="40" />
            </Link>
          </div>

          <nav id="main-navigation" aria-label="Main navigation" className="header-nav">
            <ul className="nav-list">
              <li><NavLink to="/kids" className="nav-link"><Baby aria-hidden="true" /> Kids</NavLink></li>
              <li><NavLink to="/adults" className="nav-link"><Shirt aria-hidden="true" /><span className="nav-adults-full">Adults / Unisex</span><span className="nav-adults-short">Adults</span></NavLink></li>
              <li><NavLink to="/celebrities" className="nav-link"><Star aria-hidden="true" /> Celebrities</NavLink></li>
              <li><NavLink to="/about" className="nav-link"><Info aria-hidden="true" /> About Us</NavLink></li>
            </ul>
          </nav>

          {searchOpen !== false && <form
            className="search-bar-container"
            role="search"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                closeSearch();
              }
            }}
            onSubmit={(event) => {
              event.preventDefault();
              searchProducts(searchQuery);
            }}
          >
            <input
              type="search"
              ref={(input) => {
                if (input && focusSearch.current) {
                  focusSearch.current = false;
                  input.focus();
                }
              }}
              aria-label="Search products"
              placeholder={isListening ? 'Listening…' : 'Search products'}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            <button
              type="button"
              className="search-bar-btn"
              aria-label="Voice search"
              onClick={handleVoiceSearch}
              style={{ color: isListening ? '#b91f20' : undefined }}
              title="Search by voice"
            >
              <Mic size={20} aria-hidden="true" />
            </button>
            <button type="submit" className="search-bar-btn" aria-label="Search">
              <Search size={20} aria-hidden="true" />
            </button>
            <button type="button" className="search-bar-btn" aria-label="Close search" onClick={closeSearch}>
              <X size={20} aria-hidden="true" />
            </button>
          </form>}

          <div className="header-actions">
            {searchOpen !== true && (
              <button
                type="button"
                className="icon-btn search-open-btn"
                aria-label="Open search"
                onClick={openSearch}
                ref={searchOpen === false ? focusButton : undefined}
              >
                <Search size={22} aria-hidden="true" />
              </button>
            )}
            <a
              className="whatsapp-chat"
              href="https://wa.me/918766749439"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Darja Fashion on WhatsApp (opens in a new tab)"
              title="Chat on WhatsApp"
            >
              <MessageCircleMore size={23} aria-hidden="true" />
            </a>
            <Link to="/account" className="icon-btn" aria-label="Account">
              <User size={22} />
            </Link>
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={22} />
              <span className="badge">{wishlistItems.length}</span>
            </Link>
            <Link id="site-cart" to="/cart" className="icon-btn" aria-label={`Cart, ${cartQuantity} ${cartQuantity === 1 ? 'item' : 'items'}`}>
              <ShoppingCart size={22} />
              <span className="badge badge-primary">{cartQuantity}</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
