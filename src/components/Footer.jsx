import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { androidAppUrl } from '../lib/settings.js';

export function Footer() {
  const { user, categories } = useStore();

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-links">
          <div className="footer-column">
            <h3>Shop</h3>
            <Link to="/shop">All products</Link>
            {categories.list.map((category) => (
              <Link key={category.id} to={`/shop?category=${category.id}`}>{category.name}</Link>
            ))}
          </div>
          <div className="footer-column">
            <h3>Your account</h3>
            {!user && <Link to="/login">Sign in</Link>}
            {!user && <Link to="/register">Create an account</Link>}
            {user && <Link to="/account">Profile</Link>}
            <Link to="/orders">My orders</Link>
            <Link to="/account/wallet">Wallet</Link>
            <Link to="/account/plans">Instalments</Link>
            <Link to="/saved">Saved items</Link>
            <Link to="/cart">Cart</Link>
          </div>
          <div className="footer-column">
            <h3>PM Market Hub</h3>
            <Link to="/help">Help</Link>
            <Link to="/account/support">Support chat</Link>
            <Link to="/terms">Terms and conditions</Link>
            <a href="https://x.com/pm_markethub" target="_blank" rel="noreferrer">X: @pm_markethub</a>
            {androidAppUrl && <a href={androidAppUrl} target="_blank" rel="noreferrer">Get the Android app</a>}
          </div>
        </div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} PM Market Hub</span></div>
    </footer>
  );
}
