import { useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { PaymentMethods, paymentNote } from '../components/PaymentMethods.jsx';
import { Empty, Loading, Pager, Problem, ProductImage, SignInNeeded } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { imageUrl, orders } from '../lib/api.js';
import { canPayOnline, formatDate, formatNaira, orderLabel } from '../lib/format.js';
import { payForOrder } from '../lib/payment.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

export function Orders() {
  useTitle('My orders');
  const { user } = useStore();
  if (!user) return <SignInNeeded from="/orders">Sign in to see your orders.</SignInNeeded>;
  return <OrderList userId={user.id} />;
}

function OrderList({ userId }) {
  const [params, setParams] = useSearchParams();
  const page = Math.max((parseInt(params.get('page'), 10) || 1) - 1, 0);
  const { data, error, loading, reload } = useLoad(`${userId}-${page}`, (options) => orders.list(userId, page, options));

  if (loading) return <Loading label="Loading your orders…" />;
  if (error) return <Problem error={error} onRetry={reload} />;
  if (!data?.content?.length) {
    return (
      <Empty title="No orders yet">
        <p>Your orders will show up here.</p>
        <Link className="button-primary" to="/shop">Start shopping</Link>
      </Empty>
    );
  }
  return (
    <section className="page-section">
      <div className="deals-title-row"><h1>My orders</h1></div>
      <ul className="order-list">
        {data.content.map((order) => (
          <li key={order.id}>
            <Link to={`/orders/${order.id}`}>
              <div>
                <strong>{order.orderNumber}</strong>
                <small>{formatDate(order.createdAt)}</small>
              </div>
              <span className="order-items">{(order.orderItems ?? []).map((item) => `${item.quantity} × ${item.productName}`).join(', ')}</span>
              <span className={`status-pill status-pill--${order.orderStatus}`}>{orderLabel(order)}</span>
              <strong>{formatNaira(order.grandTotal)}</strong>
            </Link>
          </li>
        ))}
      </ul>
      {data.totalPages > 1 && <Pager page={page} totalPages={data.totalPages} onChange={(index) => setParams(index ? { page: String(index + 1) } : {})} />}
    </section>
  );
}

export function OrderDetails() {
  useTitle('Order');
  const { orderId } = useParams();
  const { user } = useStore();
  if (!user) return <SignInNeeded from={`/orders/${orderId}`}>Sign in to see this order.</SignInNeeded>;
  if (!/^\d+$/.test(orderId)) return <OrderNotFound />;
  return <OrderView key={orderId} orderId={orderId} />;
}

function OrderNotFound() {
  return <Empty title="Order not found"><Link className="button-primary" to="/orders">My orders</Link></Empty>;
}

function OrderView({ orderId }) {
  const location = useLocation();
  const { user, notify, refreshCart } = useStore();
  const [method, setMethod] = useState('card');
  const details = useLoad(orderId, (options) => orders.get(orderId, options));
  const tracking = useLoad(orderId, (options) => orders.tracking(orderId, options));
  const [busy, setBusy] = useState('');
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [problem, setProblem] = useState(location.state?.paymentProblem || '');

  if (details.loading) return <Loading label="Loading your order…" />;
  if (details.error) {
    return [403, 404].includes(details.error.status)
      ? <OrderNotFound />
      : <Problem error={details.error} onRetry={details.reload} />;
  }

  const { order, orderItems } = details.data;
  const payable = canPayOnline(order);
  const pickup = order.fulfillmentType === 'PICKUP';
  const onPlan = order.paymentType === 'INSTALLMENT';
  // On a plan only the first instalment is paid here; the rest is paid from the plan.
  const firstInstalment = (order.installments ?? []).find((row) => row.installmentNumber === 1);
  const amountNow = onPlan ? firstInstalment?.amountDue ?? 0 : order.grandTotal;
  const hasInvoice = order.isPaid || Boolean(order.paidAt);

  const pay = async () => {
    setBusy('pay');
    setProblem('');
    try {
      const paid = await payForOrder(method, { userId: user.id, orderId: order.id, amount: amountNow });
      if (!paid) return;
      notify('Payment received. Thank you!');
      refreshCart();
      details.reload();
      tracking.reload();
    } catch (error) {
      setProblem(error.message);
    }
    setBusy('');
  };
  const cancel = async () => {
    setBusy('cancel');
    setProblem('');
    try {
      await orders.cancel(order.id, 'Cancelled by the customer on the website');
      notify('Your cancellation request has been sent.');
      details.reload();
      tracking.reload();
    } catch (error) {
      setProblem(error.message);
    } finally {
      setConfirmingCancel(false);
      setBusy('');
    }
  };

  return (
    <section className="page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/orders">My orders</Link>
        <span aria-current="page">{order.orderNumber}</span>
      </nav>
      <div className="deals-title-row">
        <h1>Order {order.orderNumber}</h1>
        <span className={`status-pill status-pill--${order.orderStatus}`}>{orderLabel(order)}</span>
      </div>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <div className="two-columns">
        <div className="stack">
          <ul className="line-items">
            {orderItems.map((item) => (
              <li key={item.id}>
                <div className="line-image"><ProductImage src={imageUrl(item.productImage)} alt="" /></div>
                <div className="line-details">
                  <Link to={`/product/${item.productId}`}>{item.productName}</Link>
                  <small>{item.quantity} × {formatNaira(item.unitPrice)}</small>
                </div>
                <strong>{formatNaira(item.total)}</strong>
              </li>
            ))}
          </ul>
          <Tracking tracking={tracking} />
        </div>
        <aside className="summary-card">
          <h2>Summary</h2>
          <p className="summary-row"><span>Placed</span><span>{formatDate(order.createdAt)}</span></p>
          <p className="summary-row"><span>{pickup ? 'Pickup' : 'Deliver to'}</span><span>{pickup ? 'At our store' : order.deliveryAddress}</span></p>
          <p className="summary-row"><span>Items</span><strong>{formatNaira(order.totalAmount)}</strong></p>
          {!pickup && <p className="summary-row"><span>Delivery</span><strong>{formatNaira(order.deliveryFee)}</strong></p>}
          <p className="summary-row summary-row--total"><span>Total</span><strong>{formatNaira(order.grandTotal)}</strong></p>
          {onPlan && order.installmentPlanId && <Link className="text-link" to={`/account/plans/${order.installmentPlanId}`}>View instalment plan</Link>}
          {hasInvoice && <Link className="text-link" to={`/orders/${order.id}/invoice`}>View invoice</Link>}
          {payable && (
            <>
              <PaymentMethods userId={user.id} amount={amountNow} value={method} onChange={setMethod} />
              <button className="button-primary" type="button" disabled={Boolean(busy)} onClick={pay}>{busy === 'pay' ? 'Please wait…' : `Pay ${onPlan ? 'first instalment' : ''} ${formatNaira(amountNow)}`.replace('  ', ' ')}</button>
              <p className="summary-note">{paymentNote(method)}</p>
              <p className="summary-note">Unpaid orders are cancelled automatically after a while.</p>
              {confirmingCancel ? (
                <div className="confirm-row">
                  <span>Cancel this order?</span>
                  <button className="remove-cart-item" type="button" disabled={Boolean(busy)} onClick={cancel}>{busy === 'cancel' ? 'Sending…' : 'Yes, cancel it'}</button>
                  <button className="button-secondary" type="button" disabled={Boolean(busy)} onClick={() => setConfirmingCancel(false)}>Keep it</button>
                </div>
              ) : (
                <button className="link-button" type="button" disabled={Boolean(busy)} onClick={() => setConfirmingCancel(true)}>Cancel order</button>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function Tracking({ tracking }) {
  if (tracking.loading) return <Loading label="Loading progress…" />;
  if (tracking.error) return <Problem error={tracking.error} onRetry={tracking.reload} />;
  const { headline, estimatedDelivery, steps = [], rider, closed } = tracking.data ?? {};

  return (
    <div className="tracking">
      <h2>{headline || 'Progress'}</h2>
      {estimatedDelivery?.label && <p>{estimatedDelivery.label}</p>}
      {rider?.name && <p>Rider: {rider.name}{rider.phoneNumber && <>, <a href={`tel:${rider.phoneNumber}`}>{rider.phoneNumber}</a></>}</p>}
      {!closed && (
        <ol>
          {steps.map((step) => (
            <li key={step.key} className={step.current ? 'current' : step.completed ? 'completed' : ''} aria-current={step.current ? 'step' : undefined}>
              <strong>{step.title}</strong>
              {step.completed && step.timestamp && <small>{formatDate(step.timestamp)}</small>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
