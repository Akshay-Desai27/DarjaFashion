import { Link, NavLink } from 'react-router-dom';
import { ShoppingCart, Heart, User, Search, Mic, Baby, Shirt, Star, Info, MessageCircleMore } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

const Header = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const { cartItems } = useCart();
  const cartQuantity = cartItems.reduce((total, item) => total + item.quantity, 0);
  const { wishlistItems } = useWishlist();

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
        <div className="container header-container">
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

          <div className="header-actions">
            <div className="search-bar-container">
              <input 
                type="text" 
                placeholder={isListening ? "Listening..." : "What are you looking for?"}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button 
                className="search-bar-btn" 
                aria-label="Voice Search"
                onClick={handleVoiceSearch}
                style={{ color: isListening ? '#ff4757' : '#4a4a4a', transition: 'color 0.3s' }}
                title="Search by voice"
              >
                <Mic size={20} />
              </button>
              <button className="search-bar-btn" aria-label="Search">
                <Search size={20} />
              </button>
            </div>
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
