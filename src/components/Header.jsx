import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { LogoMark } from './ui.jsx';

export function Header() {
  const { user, signOut, unreadCount, refreshUnread, cartCount, savedItems, categories } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const currentSearch = location.pathname === '/shop' ? new URLSearchParams(location.search).get('search') || '' : '';
  const [search, setSearch] = useState(currentSearch);

  useEffect(() => setSearch(currentSearch), [currentSearch]);
  useEffect(() => setMenuOpen(false), [location]);
  // Keeps the unread count current as the customer moves around the site.
  useEffect(() => {
    refreshUnread().catch(() => {});
  }, [location.pathname, user?.id, refreshUnread]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    const text = search.trim();
    navigate(text ? `/shop?search=${encodeURIComponent(text)}` : '/shop');
  };
  const leave = () => {
    signOut();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className="site-header">
        <div className="utility-bar">
          <Link to="/#outlet">PM Outlet</Link>
          <Link to="/account/support">PM Business</Link>
          <Link to="/#drops">App Drops</Link>
        </div>
        <div className="main-nav">
          <Link className="brand-logo" to="/" aria-label="PM Market Hub home"><LogoMark /></Link>
          <button className="menu-button" type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <span aria-hidden="true"></span>
            <strong>Menu</strong>
          </button>
          <form className="search-box" role="search" onSubmit={submitSearch}>
            <input type="search" aria-label="Search products" placeholder="Search PM Market Hub" maxLength={80} value={search} onChange={(event) => setSearch(event.target.value)} />
            <button type="submit" aria-label="Search"></button>
          </form>
          <Link className="store-link" to="/#home-picks">Enugu</Link>
          <Link className="cart-link" to="/cart" aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}><span>{cartCount}</span> Cart</Link>
        </div>
        <nav className="category-nav" aria-label="Primary">
          <div className="primary-links">
            <Link to="/shop">Gift Ideas</Link>
            <Link to="/#featured">Top Deals</Link>
            <Link to="/#daily">Deal of the Day</Link>
            <Link to="/#member">PM Memberships</Link>
            <Link to="/account/plans">Credit Cards</Link>
            <button className="saved-link" type="button" onClick={() => setMenuOpen(true)}>More</button>
          </div>
          <div className="account-links">
            {user ? (
              <>
                <NavLink to="/account">Account{unreadCount > 0 && <span className="count" title="Unread notifications">{unreadCount}</span>}</NavLink>
                <button className="saved-link" type="button" onClick={leave}>Sign out</button>
              </>
            ) : (
              <NavLink to="/login">Sign In</NavLink>
            )}
            <NavLink to="/recent">Recently Viewed</NavLink>
            <NavLink to="/orders">Order Status</NavLink>
            <Link className="saved-link" to="/saved"><span>{savedItems.length}</span> Saved Items</Link>
          </div>
        </nav>
      </header>

      {menuOpen && (
        <div className="menu-layer" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="menu-scrim" type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setMenuOpen(false)}></button>
          <aside className="drawer">
            <div className="drawer-head">
              <strong>{user ? `Hi, ${user.firstName || 'there'}` : 'PM Menu'}</strong>
              <button type="button" aria-label="Close menu" autoFocus onClick={() => setMenuOpen(false)}></button>
            </div>
            <DrawerLink to="/shop">All products</DrawerLink>
            {categories.list.map((category) => (
              <DrawerLink key={category.id} to={`/shop?category=${category.id}`}>{category.name}</DrawerLink>
            ))}
            <DrawerLink to="/recent">Recently viewed</DrawerLink>
            <DrawerLink to="/saved">Saved items</DrawerLink>
            <DrawerLink to="/orders">My orders</DrawerLink>
            <DrawerLink to="/help">Help</DrawerLink>
            {user ? (
              <>
                <DrawerLink to="/account">Your account</DrawerLink>
                <DrawerLink to="/account/wallet">Wallet</DrawerLink>
                <DrawerLink to="/account/notifications">Notifications{unreadCount > 0 && ` (${unreadCount})`}</DrawerLink>
                <button type="button" className="drawer-item" onClick={leave}><span>Sign out</span></button>
              </>
            ) : (
              <>
                <DrawerLink to="/login">Sign in</DrawerLink>
                <DrawerLink to="/register">Create an account</DrawerLink>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

function DrawerLink({ to, children }) {
  return (
    <Link className="drawer-item" to={to}>
      <span>{children}</span>
      <i aria-hidden="true"></i>
    </Link>
  );
}
