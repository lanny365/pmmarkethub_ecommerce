import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { AccountLayout } from './components/AccountLayout.jsx';
import { FloatTools } from './components/FloatTools.jsx';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { Empty, Notice } from './components/ui.jsx';
import { useTitle } from './lib/useLoad.js';
import { ForgotPassword, Login, Register } from './pages/Auth.jsx';
import { Addresses } from './pages/account/Addresses.jsx';
import { Identity } from './pages/account/Identity.jsx';
import { Notifications } from './pages/account/Notifications.jsx';
import { PlanDetails, Plans } from './pages/account/Plans.jsx';
import { Profile } from './pages/account/Profile.jsx';
import { Support } from './pages/account/Support.jsx';
import { Wallet } from './pages/account/Wallet.jsx';
import { Cart, Saved } from './pages/Cart.jsx';
import { Checkout } from './pages/Checkout.jsx';
import { Faqs } from './pages/Faqs.jsx';
import { Home } from './pages/Home.jsx';
import { Invoice } from './pages/Invoice.jsx';
import { OrderDetails, Orders } from './pages/Orders.jsx';
import { PaymentCallback, WalletCallback } from './pages/PaymentCallback.jsx';
import { Product } from './pages/Product.jsx';
import { Recent } from './pages/Recent.jsx';
import { Shop } from './pages/Shop.jsx';
import { Terms } from './pages/Terms.jsx';

export default function App() {
  const { pathname, hash, key } = useLocation();
  // Links such as /#daily go to that part of the page, every time they are clicked.
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, hash && key]);

  return (
    <div className="app-shell">
      <Header />
      <main className="page-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:productId" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment/callback" element={<PaymentCallback />} />
          <Route path="/wallet/callback" element={<WalletCallback />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:orderId" element={<OrderDetails />} />
          <Route path="/orders/:orderId/invoice" element={<Invoice />} />
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<Profile />} />
            <Route path="wallet" element={<Wallet />} />
            <Route path="plans" element={<Plans />} />
            <Route path="plans/:planId" element={<PlanDetails />} />
            <Route path="identity" element={<Identity />} />
            <Route path="addresses" element={<Addresses />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="support" element={<Support />} />
          </Route>
          <Route path="/recent" element={<Recent />} />
          <Route path="/help" element={<Faqs />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <FloatTools />
      <Notice />
    </div>
  );
}

function NotFound() {
  useTitle('Page not found');
  return <Empty title="Page not found"><Link className="button-primary" to="/">Go to the home page</Link></Empty>;
}
