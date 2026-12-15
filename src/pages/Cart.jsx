import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, Loading, Problem, ProductImage, QuantityPicker, SignInNeeded } from '../components/ui.jsx';
import { MAX_QUANTITY, useStore } from '../context/StoreContext.jsx';
import { formatNaira } from '../lib/format.js';
import { useTitle } from '../lib/useLoad.js';

export function Cart() {
  useTitle('Cart');
  const { cartItems, cartState, cartTotal, refreshCart, setCartQuantity, removeFromCart, notify } = useStore();
  const [busy, setBusy] = useState(false);

  const change = async (action) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (cartState.loading) return <Loading label="Loading your cart…" />;
  if (cartState.error) return <Problem error={cartState.error} onRetry={refreshCart} />;
  if (!cartItems.length) {
    return (
      <Empty title="Your cart is empty">
        <p>Add something you like and it will show up here.</p>
        <Link className="button-primary" to="/shop">Start shopping</Link>
      </Empty>
    );
  }

  const unavailable = cartItems.some((item) => !item.available);
  return (
    <section className="page-section">
      <div className="deals-title-row"><h1>Your cart</h1></div>
      <div className="two-columns">
        <ul className="line-items">
          {cartItems.map((item) => (
            <li key={item.productId}>
              <div className="line-image"><ProductImage src={item.image} alt="" /></div>
              <div className="line-details">
                {item.available ? <Link to={`/product/${item.productId}`}>{item.name}</Link> : <span>{item.name}</span>}
                {item.available && <small>{formatNaira(item.price)} each</small>}
                <div className="line-actions">
                  {item.available && (
                    <QuantityPicker
                      label={`Quantity of ${item.name}`}
                      value={item.quantity}
                      max={MAX_QUANTITY}
                      disabled={busy}
                      onChange={(quantity) => change(() => setCartQuantity(item.productId, quantity))}
                    />
                  )}
                  <button className="remove-cart-item" type="button" disabled={busy} aria-label={`Remove ${item.name}`} onClick={() => change(() => removeFromCart(item.productId))}>Remove</button>
                </div>
              </div>
              <strong>{item.available ? formatNaira(item.price * item.quantity) : ''}</strong>
            </li>
          ))}
        </ul>
        <aside className="summary-card">
          <h2>Summary</h2>
          <p className="summary-row"><span>Items</span><strong>{formatNaira(cartTotal)}</strong></p>
          <p className="summary-note">Delivery is worked out at checkout from your address.</p>
          {unavailable
            ? <p className="form-error">Remove the items that are no longer available to continue.</p>
            : <Link className="button-primary" to="/checkout">Go to checkout</Link>}
        </aside>
      </div>
    </section>
  );
}

export function Saved() {
  useTitle('Saved items');
  const { user, savedItems, toggleSaved, addToCart, notify } = useStore();
  const [busyId, setBusyId] = useState(null);

  if (!user) return <SignInNeeded from="/saved">Sign in to see the items you saved.</SignInNeeded>;
  if (!savedItems.length) {
    return (
      <Empty title="No saved items yet">
        <p>Tap the heart on any product to keep it here.</p>
        <Link className="button-primary" to="/shop">Browse products</Link>
      </Empty>
    );
  }

  const run = async (productId, action, done) => {
    setBusyId(productId);
    try {
      await action();
      if (done) notify(done);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="page-section">
      <div className="deals-title-row"><h1>Saved items</h1></div>
      <ul className="line-items">
        {savedItems.map((item) => (
          <li key={item.productId}>
            <div className="line-image"><ProductImage src={item.image} alt="" /></div>
            <div className="line-details">
              <Link to={`/product/${item.productId}`}>{item.name}</Link>
              <small>{formatNaira(item.price)}</small>
              <div className="line-actions">
                <button className="button-primary" type="button" disabled={busyId === item.productId} onClick={() => run(item.productId, () => addToCart({ id: item.productId }), `${item.name} added to your cart.`)}>Add to cart</button>
                <button className="remove-cart-item" type="button" disabled={busyId === item.productId} aria-label={`Remove ${item.name}`} onClick={() => run(item.productId, () => toggleSaved(item.productId))}>Remove</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
