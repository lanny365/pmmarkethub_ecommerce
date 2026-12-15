import { useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Empty, Loading, Problem, SignInNeeded } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { orders, wallet } from '../lib/api.js';
import { formatNaira } from '../lib/format.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Bank-side confirmation can lag a few seconds behind the customer returning here.
async function confirmPayment(reference, signal) {
  let payment = null;
  for (let attempt = 0; attempt < 4 && !signal.aborted; attempt += 1) {
    if (attempt) await wait(2500);
    if (signal.aborted) break;
    payment = await orders.verifyPayment(reference);
    if (payment?.status === 'COMPLETED' || payment?.status === 'FAILED') break;
  }
  return payment;
}

// Adding money answers 400 until the bank has confirmed the payment.
async function confirmFunding(reference, signal) {
  for (let attempt = 0; attempt < 4 && !signal.aborted; attempt += 1) {
    if (attempt) await wait(2500);
    if (signal.aborted) break;
    try {
      return await wallet.confirmFunding(reference);
    } catch (error) {
      if (error.status !== 400) throw error;
    }
  }
  return null;
}

export function PaymentCallback() {
  useTitle('Payment');
  return <Returned backTo="/orders" backLabel="My orders" Result={PaymentResult} />;
}

export function WalletCallback() {
  useTitle('Add money');
  return <Returned backTo="/account/wallet" backLabel="Your wallet" Result={FundingResult} />;
}

function Returned({ backTo, backLabel, Result }) {
  const [params] = useSearchParams();
  const location = useLocation();
  const { user } = useStore();
  const reference = params.get('reference') || params.get('trxref');

  if (!reference) {
    return (
      <Empty title="No payment to check">
        <Link className="button-primary" to={backTo}>{backLabel}</Link>
      </Empty>
    );
  }
  if (!user) {
    return (
      <SignInNeeded from={location.pathname + location.search}>
        Sign in to see the result of your payment. If you paid in the app, go back to the app.
      </SignInNeeded>
    );
  }
  return <Result reference={reference} />;
}

function FundingResult({ reference }) {
  const { data: funding, error, loading, reload } = useLoad(reference, ({ signal }) => confirmFunding(reference, signal));
  if (loading) return <Loading label="Confirming your payment. Please keep this page open…" />;
  if (error) return <Problem error={error} onRetry={reload} />;
  if (funding) {
    return (
      <Empty title="Money added">
        <p>We added {formatNaira(funding.amount)}. Your wallet balance is now {formatNaira(funding.walletBalance)}.</p>
        <Link className="button-primary" to="/account/wallet">Your wallet</Link>
      </Empty>
    );
  }
  return (
    <Empty title="Payment not confirmed yet">
      <p>If you were charged, do not pay again. Your balance updates by itself when the bank confirms it.</p>
      <p>Payment reference: {reference}</p>
      <button className="button-primary" type="button" onClick={reload}>Check again</button>{' '}
      <Link className="button-secondary" to="/account/wallet">Your wallet</Link>
    </Empty>
  );
}

function PaymentResult({ reference }) {
  const { refreshCart } = useStore();
  const { data: payment, error, loading, reload } = useLoad(reference, ({ signal }) => confirmPayment(reference, signal));
  const completed = payment?.status === 'COMPLETED';

  // The server empties the cart once an order is paid.
  useEffect(() => {
    if (completed) refreshCart();
  }, [completed, refreshCart]);

  if (loading) return <Loading label="Confirming your payment. Please keep this page open…" />;
  if (error) return <Problem error={error} onRetry={reload} />;

  const orderLink = payment?.orderId ? `/orders/${payment.orderId}` : '/orders';
  if (completed) {
    return (
      <Empty title="Payment received. Thank you!">
        <p>We have received {formatNaira(payment.amount)}. Your payment reference is {reference}.</p>
        <Link className="button-primary" to={orderLink}>View your order</Link>
      </Empty>
    );
  }
  if (payment?.status === 'FAILED') {
    return (
      <Empty title="Payment did not go through">
        <p>Your order is still saved, so you can try paying again.</p>
        <Link className="button-primary" to={orderLink}>Go to your order</Link>
      </Empty>
    );
  }
  return (
    <Empty title="Payment not confirmed yet">
      <p>If you were charged, do not pay again. Your order updates by itself when the bank confirms it.</p>
      <p>Payment reference: {reference}</p>
      <button className="button-primary" type="button" onClick={reload}>Check again</button>{' '}
      <Link className="button-secondary" to={orderLink}>Go to your order</Link>
    </Empty>
  );
}
