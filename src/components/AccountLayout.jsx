import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { SignInNeeded } from './ui.jsx';

export function AccountLayout() {
  const { user, unreadCount } = useStore();
  const { pathname } = useLocation();
  if (!user) return <SignInNeeded from={pathname}>Sign in to see your account.</SignInNeeded>;

  return (
    <div className="account-page">
      <nav className="account-nav" aria-label="Your account">
        <NavLink to="/account" end>Profile</NavLink>
        <NavLink to="/orders">My orders</NavLink>
        <NavLink to="/account/wallet">Wallet</NavLink>
        <NavLink to="/account/plans">Instalments</NavLink>
        <NavLink to="/account/identity">Identity checks</NavLink>
        <NavLink to="/account/addresses">Addresses</NavLink>
        <NavLink to="/account/notifications">Notifications{unreadCount > 0 && <span className="count">{unreadCount}</span>}</NavLink>
        <NavLink to="/account/support">Support chat</NavLink>
      </nav>
      <div className="account-body" key={user.id}><Outlet /></div>
    </div>
  );
}
