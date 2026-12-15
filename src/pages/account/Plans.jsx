import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Empty, Loading, Problem } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { instalments, wallet } from '../../lib/api.js';
import { formatDay, formatNaira } from '../../lib/format.js';
import { FREQUENCIES } from '../../lib/instalments.js';
import { useLoad, useTitle } from '../../lib/useLoad.js';

const ROW_LABELS = { PAID: 'Paid', PENDING: 'To pay', OVERDUE: 'Overdue', CANCELLED: 'Cancelled' };
const frequencyLabel = (id) => FREQUENCIES.find((frequency) => frequency.id === id)?.label.toLowerCase() ?? '';
const isOwed = (row) => row.status === 'PENDING' || row.status === 'OVERDUE';

const planStatus = (plan) => {
  if (plan.status === 'COMPLETED') return 'Fully paid';
  if (plan.status === 'CANCELLED') return 'Cancelled';
  return plan.downPaymentPaid ? 'In progress' : 'Awaiting first payment';
};

export function Plans() {
  useTitle('Your instalment plans');
  const { user } = useStore();
  const plans = useLoad('plans', (options) => instalments.list(user.id, options));
  if (plans.loading) return <Loading label="Loading your plans…" />;
  if (plans.error) return <Problem error={plans.error} onRetry={plans.reload} />;

  // A plan with no order is a checkout that was started and left.
  const started = (plans.data ?? []).filter((plan) => plan.orderId).sort((a, b) => b.id - a.id);
  if (!started.length) {
    return (
      <Empty title="No instalment plans yet">
        <p>Choose “Pay in instalments” at checkout to start one.</p>
        <Link className="button-primary" to="/account/identity">Complete your identity checks</Link>
      </Empty>
    );
  }
  return (
    <section className="panel">
      <h1>Your instalment plans</h1>
      <ul className="plain-list">
        {started.map((plan) => (
          <li key={plan.id}>
            <div>
              <Link className="text-link" to={`/account/plans/${plan.id}`}>{formatNaira(plan.totalPayable)}, paid {frequencyLabel(plan.frequency)}</Link>
              <small>{plan.completedInstallments ?? 0} of {plan.numberOfInstallments} payments made</small>
            </div>
            <span className="status-pill">{planStatus(plan)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PlanDetails() {
  useTitle('Instalment plan');
  const { planId } = useParams();
  const plan = useLoad(planId, (options) => instalments.get(planId, options));
  if (plan.loading) return <Loading label="Loading your plan…" />;
  if (plan.error) {
    return [400, 403, 404].includes(plan.error.status)
      ? <Empty title="Plan not found"><Link className="button-primary" to="/account/plans">Your plans</Link></Empty>
      : <Problem error={plan.error} onRetry={plan.reload} />;
  }
  return <Plan plan={plan.data} onPaid={plan.reload} />;
}

function Plan({ plan, onPaid }) {
  const { user, notify } = useStore();
  const balance = useLoad('balance', (options) => wallet.balance(user.id, options));
  const [confirming, setConfirming] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const rows = [...(plan.installments ?? [])].sort((a, b) => a.installmentNumber - b.installmentNumber);
  const owed = rows.filter(isOwed);
  const owedTotal = owed.reduce((total, row) => total + row.amountDue, 0);
  const choices = {
    next: { amount: owed[0]?.amountDue, pay: () => instalments.payNext(plan.id) },
    all: { amount: owedTotal, pay: () => instalments.payAll(plan.id) },
  };
  const chosen = choices[confirming];
  const tooLow = Boolean(chosen && balance.data && Number(balance.data.balance) < chosen.amount);

  const pay = async () => {
    setBusy(true);
    setError('');
    try {
      await chosen.pay();
      notify('Payment received. Thank you!');
      onPaid();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
      setConfirming('');
    }
  };

  return (
    <section className="panel">
      <h1>Instalment plan</h1>
      {plan.orderId && <p className="summary-row"><span>Order</span><Link className="text-link" to={`/orders/${plan.orderId}`}>View order</Link></p>}
      <p className="summary-row"><span>Goods</span><strong>{formatNaira(plan.totalAmount)}</strong></p>
      {plan.insuranceAmount > 0 && <p className="summary-row"><span>Insurance</span><strong>{formatNaira(plan.insuranceAmount)}</strong></p>}
      {plan.deliveryFee > 0 && <p className="summary-row"><span>Delivery</span><strong>{formatNaira(plan.deliveryFee)}</strong></p>}
      <p className="summary-row summary-row--total"><span>Left to pay</span><strong>{formatNaira(owedTotal)}</strong></p>

      {!plan.downPaymentPaid && plan.orderId && (
        <p className="callout">Your first payment has not been made. <Link to={`/orders/${plan.orderId}`}>Pay it from your order</Link>.</p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {plan.downPaymentPaid && owed.length > 0 && !chosen && (
        <div className="row-actions">
          <button className="button-primary" type="button" onClick={() => setConfirming('next')}>Pay next instalment: {formatNaira(owed[0].amountDue)}</button>
          {owed.length > 1 && <button className="button-secondary" type="button" onClick={() => setConfirming('all')}>Pay everything left</button>}
        </div>
      )}
      {chosen && (
        <div className="callout">
          <p>Take {formatNaira(chosen.amount)} from your wallet? {balance.data && `Your balance is ${formatNaira(balance.data.balance)}.`}</p>
          {tooLow && <p>That is not enough. <Link to="/account/wallet">Add money to your wallet</Link></p>}
          <div className="row-actions">
            <button className="button-primary" type="button" disabled={busy || tooLow} onClick={pay}>{busy ? 'Paying…' : 'Yes, pay'}</button>
            <button className="button-secondary" type="button" disabled={busy} onClick={() => setConfirming('')}>Not now</button>
          </div>
        </div>
      )}
      <Schedule rows={rows} />
    </section>
  );
}

export function Schedule({ rows }) {
  return (
    <div className="table-scroll">
      <table className="schedule">
        <thead><tr><th>#</th><th>Due</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.installmentNumber}>
              <td>{row.installmentNumber}</td>
              <td>{formatDay(row.dueDate)}</td>
              <td>{formatNaira(row.amountDue)}{row.defaultCharge > 0 && <small>includes a {formatNaira(row.defaultCharge)} late charge</small>}</td>
              <td>{ROW_LABELS[row.status] ?? row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
