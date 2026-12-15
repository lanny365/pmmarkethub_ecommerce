import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { androidAppUrl } from '../lib/settings.js';

export function Footer() {
  const { user, categories } = useStore();

  return (
    <footer className="site-footer">
      <div className="footer-support">
        <Link to="/help"><span aria-hidden="true">?</span>Visit our Support Center</Link>
        <Link to="/orders"><span aria-hidden="true">✓</span>Check your Order Status</Link>
        <Link to="/terms"><span aria-hidden="true">↗</span>Shipping, Delivery &amp; Store Pickup</Link>
        <Link to="/terms"><span aria-hidden="true">↺</span>Returns &amp; Exchanges</Link>
      </div>
      <div className="footer-main">
        <div className="footer-links">
          <div className="footer-column">
            <h3>Order &amp; Purchases</h3>
            <Link to="/orders">Check Order Status</Link>
            <Link to="/cart">Cart</Link>
            <Link to="/saved">Saved Items</Link>
            <Link to="/recent">Recently Viewed</Link>
          </div>
          <div className="footer-column">
            <h3>Support &amp; Services</h3>
            <Link to="/help">Visit our Support Center</Link>
            <Link to="/account/support">Contact Us</Link>
            <Link to="/account/notifications">Notifications</Link>
          </div>
          <div className="footer-column">
            <h3>Payment Options</h3>
            <Link to="/account/wallet">PM Wallet</Link>
            <Link to="/account/plans">Buy Now, Pay Later</Link>
            <Link to="/account/identity">Identity Checks</Link>
          </div>
          <div className="footer-column">
            <h3>Shop</h3>
            <Link to="/shop">All Products</Link>
            {categories.list.slice(0, 6).map((category) => (
              <Link key={category.id} to={`/shop?category=${category.id}`}>{category.name}</Link>
            ))}
          </div>
        </div>
        <aside className="footer-connect">
          {user ? <Link to="/account">Your Account</Link> : <Link to="/login">Sign in or Create Account</Link>}
          {androidAppUrl && (
            <div className="footer-app">
              <h3>PM Market Hub app</h3>
              <a href={androidAppUrl} target="_blank" rel="noreferrer">Get the Android app ›</a>
            </div>
          )}
          <a className="footer-x-account" href="https://x.com/pm_markethub" target="_blank" rel="noreferrer">X account: @pm_markethub</a>
        </aside>
      </div>
      <div className="footer-bottom">
        <p>PM Market Hub helps you compare deals, order essentials, and manage support in one place.</p>
        <div>
          <Link to="/terms">Terms</Link>
          <span>© {new Date().getFullYear()} PM Market Hub</span>
        </div>
      </div>
    </footer>
  );
}
