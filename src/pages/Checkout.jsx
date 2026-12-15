import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PaymentMethods, paymentNote } from '../components/PaymentMethods.jsx';
import { Empty, Loading, Problem, SignInNeeded } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { addresses, instalments, orders, places } from '../lib/api.js';
import { canPayOnline, formatNaira } from '../lib/format.js';
import { FREQUENCIES, planLength, useIdentitySteps } from '../lib/instalments.js';
import { payForOrder } from '../lib/payment.js';
import { useLoad, useTitle } from '../lib/useLoad.js';
import { Schedule } from './account/Plans.jsx';

const itemsKey = (items) => items.map((item) => `${item.productId}x${item.quantity}`).sort().join();

// A price worked out by the server for `key`, or nothing while `key` is null. Waits for a
// pause in typing so it is not asked on every letter.
function useQuote(key, request) {
  const [state, setState] = useState({ key: null, data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const ask = useRef(request);
  ask.current = request;

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    setState({ key: null, data: null, error: null });
    const timer = setTimeout(() => {
      ask.current({ signal: controller.signal }).then(
        (data) => !controller.signal.aborted && setState({ key, data, error: null }),
        (error) => !controller.signal.aborted && setState({ key, data: null, error }),
      );
    }, 700);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, attempt]);

  const current = key !== null && state.key === key;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: key !== null && !current,
    retry: () => setAttempt((count) => count + 1),
  };
}

export function Checkout() {
  useTitle('Checkout');
  const { user, cartState, refreshCart } = useStore();

  if (!user) return <SignInNeeded from="/checkout">Your cart is kept while you sign in or create an account.</SignInNeeded>;
  if (cartState.loading) return <Loading label="Loading your cart…" />;
  if (cartState.error) return <Problem error={cartState.error} onRetry={refreshCart} />;
  return <CheckoutForm />;
}

function CheckoutForm() {
  const { user, cartItems, cartTotal, refreshCart, notify } = useStore();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState(true);
  const [address, setAddress] = useState('');
  const [stateId, setStateId] = useState('');
  const [lgaId, setLgaId] = useState('');
  const [phone, setPhone] = useState(user.phoneNumber);
  const [notes, setNotes] = useState('');
  const [onPlan, setOnPlan] = useState(false);
  const [frequency, setFrequency] = useState('MONTHLY');
  const [duration, setDuration] = useState(3);
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [method, setMethod] = useState('card');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const states = useLoad('states', places.states);
  const lgas = useLoad(`lgas-${stateId}`, (options) => (stateId ? places.lgas(stateId, options) : Promise.resolve([])));
  const branches = useLoad('branches', places.branches);
  const savedAddresses = useLoad('addresses', (options) => addresses.list(user.id, options));
  const identityStatus = useIdentitySteps(user.id);
  const recent = useLoad(`recent-${user.id}`, (options) => orders.list(user.id, 0, options));
  const pickupPoint = (branches.data ?? []).find((branch) => branch.headOffice);
  const cartKey = itemsKey(cartItems);
  const unpaid = (recent.data?.content ?? []).find((order) => canPayOnline(order) && itemsKey(order.orderItems ?? []) === cartKey);

  const trimmedAddress = address.trim();
  const quoteKey = delivery && cartKey && stateId && lgaId && trimmedAddress.length >= 5
    ? [stateId, lgaId, trimmedAddress, cartKey].join('|')
    : null;

  const fulfilment = delivery
    ? { fulfillmentType: 'DELIVERY', deliveryAddress: trimmedAddress, deliveryStateId: Number(stateId), deliveryLgaId: Number(lgaId) }
    : { fulfillmentType: 'PICKUP' };
  const planDetails = { userId: user.id, frequency, ...planLength(frequency, duration), includeInsurance, ...fulfilment };

  // The server prices the same address again when the order is placed.
  const quote = useQuote(quoteKey, (options) => orders.deliveryQuote({ userId: user.id, ...fulfilment }, options));
  const fee = delivery ? quote.data && Number(quote.data.deliveryFee) : 0;
  const deliveryReady = fee !== null;

  const identityReady = identityStatus.data?.ready === true;
  const plan = useQuote(
    onPlan && identityReady && deliveryReady && cartKey
      ? ['plan', frequency, duration, includeInsurance, quoteKey ?? 'pickup', cartKey].join('|')
      : null,
    (options) => instalments.preview(planDetails, options),
  );

  if (!cartItems.length) {
    return (
      <Empty title="Your cart is empty">
        <p>Add something to your cart to check out.</p>
        <Link className="button-primary" to="/shop">Start shopping</Link>
      </Empty>
    );
  }
  if (cartItems.some((item) => !item.available)) {
    return (
      <Empty title="Some items are no longer available">
        <p>Remove them from your cart to continue.</p>
        <Link className="button-primary" to="/cart">Back to cart</Link>
      </Empty>
    );
  }

  const total = cartTotal + (fee ?? 0);
  const ready = onPlan ? Boolean(plan.data) : deliveryReady;
  const amountNow = onPlan ? plan.data?.firstPaymentAmount ?? 0 : total;
  const unit = FREQUENCIES.find((item) => item.id === frequency).unit;

  const placeOrder = async (event) => {
    event.preventDefault();
    if (placing || !ready) return;
    setPlacing(true);
    setError('');

    let order;
    try {
      const savedPlan = onPlan ? await instalments.create(planDetails) : null;
      const result = await orders.place({
        userId: user.id,
        paymentType: onPlan ? 'INSTALLMENT' : 'FULL_PAYMENT',
        ...(savedPlan && { installmentPlanId: savedPlan.id }),
        deliveryPhone: phone.trim(),
        notes: notes.trim() || null,
        ...fulfilment,
      });
      order = result.order;
    } catch (problem) {
      setError(problem.message);
      setPlacing(false);
      // The order may have been saved even though the reply was lost.
      recent.reload();
      return;
    }

    // The order exists from here on. If payment cannot start, the customer pays from the
    // order page, so trying again never creates a second order.
    try {
      const paid = await payForOrder(method, { userId: user.id, orderId: order.id, amount: amountNow });
      if (paid) {
        refreshCart();
        notify('Payment received. Thank you!');
        navigate(`/orders/${order.id}`, { replace: true });
      }
    } catch (problem) {
      navigate(`/orders/${order.id}`, { replace: true, state: { paymentProblem: problem.message } });
    }
  };

  return (
    <section className="page-section">
      <div className="deals-title-row"><h1>Checkout</h1></div>
      {unpaid && !placing && (
        <p className="callout">
          You already placed this order and have not paid for it yet.{' '}
          <Link to={`/orders/${unpaid.id}`}>Pay for order {unpaid.orderNumber}</Link> instead of ordering again.
        </p>
      )}
      <form className="two-columns" onSubmit={placeOrder}>
        <div className="form checkout-form">
          <div className="delivery-choice">
            <h2>How would you like to get it?</h2>
            <div>
              <button className={delivery ? 'active' : ''} type="button" aria-pressed={delivery} onClick={() => setDelivery(true)}>Deliver to me</button>
              <button className={delivery ? '' : 'active'} type="button" aria-pressed={!delivery} onClick={() => setDelivery(false)}>I will pick it up</button>
            </div>
          </div>

          {delivery ? (
            <>
              {states.error && <Problem error={states.error} onRetry={states.reload} />}
              <div className="form-pair">
                <label>
                  State
                  <select required value={stateId} disabled={!states.data} onChange={(event) => { setStateId(event.target.value); setLgaId(''); }}>
                    <option value="">{states.loading ? 'Loading…' : 'Choose a state'}</option>
                    {(states.data ?? []).map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
                  </select>
                </label>
                <label>
                  Local government area
                  <select required value={lgaId} disabled={!stateId || !lgas.data} onChange={(event) => setLgaId(event.target.value)}>
                    <option value="">{stateId && lgas.loading ? 'Loading…' : 'Choose an area'}</option>
                    {(lgas.data ?? []).map((lga) => <option key={lga.id} value={lga.id}>{lga.name}</option>)}
                  </select>
                </label>
              </div>
              {lgas.error && <Problem error={lgas.error} onRetry={lgas.reload} />}
              {savedAddresses.data?.length > 0 && (
                <label>
                  Saved addresses
                  <select value={savedAddresses.data.some((item) => item.address === address) ? address : ''} onChange={(event) => setAddress(event.target.value)}>
                    <option value="">Use a different address</option>
                    {savedAddresses.data.map((item) => <option key={item.id} value={item.address}>{item.address}</option>)}
                  </select>
                </label>
              )}
              <label>Street address<input autoComplete="street-address" required minLength={5} maxLength={500} placeholder="House number, street, nearest landmark" value={address} onChange={(event) => setAddress(event.target.value)} /></label>
            </>
          ) : (
            <div className="callout">
              <strong>Pickup point</strong>
              {pickupPoint
                ? <p>{[pickupPoint.branchName, pickupPoint.address, pickupPoint.phone].filter(Boolean).join(', ')}</p>
                : <p>{branches.loading ? 'Loading…' : 'We will contact you with the pickup address.'}</p>}
            </div>
          )}

          <label>Phone number<input type="tel" autoComplete="tel" required pattern="[+0-9][0-9 \-]{9,16}" title="Enter a valid phone number" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label>Note for us (optional)<textarea rows={3} maxLength={250} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>

          <div className="delivery-choice">
            <h2>How would you like to pay?</h2>
            <div>
              <button className={onPlan ? '' : 'active'} type="button" aria-pressed={!onPlan} onClick={() => setOnPlan(false)}>Pay in full</button>
              <button className={onPlan ? 'active' : ''} type="button" aria-pressed={onPlan} onClick={() => setOnPlan(true)}>Pay in instalments</button>
            </div>
          </div>
          {onPlan && identityStatus.loading && <Loading label="Checking your account…" />}
          {onPlan && identityStatus.error && <Problem error={identityStatus.error} onRetry={identityStatus.reload} />}
          {onPlan && identityStatus.data && !identityReady && (
            <p className="callout">
              Complete your identity checks first. Still to do: {identityStatus.data.steps.filter((step) => !step.done).map((step) => step.label).join(', ')}.{' '}
              <Link to="/account/identity">Go to identity checks</Link>
            </p>
          )}
          {onPlan && identityReady && (
            <>
              <div className="form-pair">
                <label>
                  How often
                  <select value={frequency} onChange={(event) => setFrequency(event.target.value)}>
                    {FREQUENCIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </label>
                <label>
                  For how long
                  <select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
                    {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {unit}{count === 1 ? '' : 's'}</option>)}
                  </select>
                </label>
              </div>
              <label className="check"><input type="checkbox" checked={includeInsurance} onChange={(event) => setIncludeInsurance(event.target.checked)} /><span>Add insurance (10% of the goods). Optional.</span></label>
              {plan.loading && <Loading label="Working out your plan…" />}
              {plan.error && <Problem error={plan.error} onRetry={plan.retry} />}
              {!plan.data && !plan.loading && !plan.error && <p className="summary-note">Enter your delivery address to see your plan.</p>}
              {plan.data && <Schedule rows={plan.data.installments ?? []} />}
            </>
          )}
        </div>

        <aside className="summary-card">
          <h2>Your order</h2>
          {cartItems.map((item) => (
            <p className="summary-row" key={item.productId}><span>{item.quantity} × {item.name}</span><strong>{formatNaira(item.price * item.quantity)}</strong></p>
          ))}
          {delivery && (
            <p className="summary-row">
              <span>Delivery</span>
              <strong>{quote.loading ? 'Working it out…' : fee !== null ? formatNaira(fee) : 'Enter your address'}</strong>
            </p>
          )}
          {delivery && quote.error && <Problem error={quote.error} onRetry={quote.retry} />}
          {plan.data?.insuranceAmount > 0 && <p className="summary-row"><span>Insurance</span><strong>{formatNaira(plan.data.insuranceAmount)}</strong></p>}
          <p className="summary-row summary-row--total"><span>Total</span><strong>{formatNaira(plan.data ? plan.data.totalPayable : total)}</strong></p>
          {plan.data && <p className="summary-row"><span>To pay now (1 of {plan.data.numberOfInstallments})</span><strong>{formatNaira(amountNow)}</strong></p>}
          <PaymentMethods userId={user.id} amount={amountNow} value={method} onChange={setMethod} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button-primary" type="submit" disabled={placing || !ready}>{placing ? 'Please wait…' : ready ? `Pay ${formatNaira(amountNow)}` : 'Pay'}</button>
          <p className="summary-note">{paymentNote(method)}</p>
        </aside>
      </form>
    </section>
  );
}
