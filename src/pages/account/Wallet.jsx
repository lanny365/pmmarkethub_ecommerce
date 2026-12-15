import { useState } from 'react';
import { Loading, Pager, Problem } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { wallet } from '../../lib/api.js';
import { formatDate, formatNaira } from '../../lib/format.js';
import { addMoneyToWallet } from '../../lib/payment.js';
import { useForm } from '../../lib/useForm.js';
import { useLoad, useTitle } from '../../lib/useLoad.js';

export function Wallet() {
  useTitle('Your wallet');
  const { user } = useStore();
  const balance = useLoad('balance', (options) => wallet.balance(user.id, options));
  const form = useForm({ amount: '' }, (values) => addMoneyToWallet(user.id, Number(values.amount)));

  return (
    <div className="stack">
      <section className="panel">
        <h1>Your wallet</h1>
        {balance.loading && <Loading label="Loading your balance…" />}
        {balance.error && <Problem error={balance.error} onRetry={balance.reload} />}
        {balance.data && <p className="wallet-balance">{formatNaira(balance.data.balance)}</p>}
        <form className="form" onSubmit={form.onSubmit}>
          <label>Amount to add (₦)<input type="number" inputMode="decimal" required min="100" step="0.01" {...form.field('amount')} /></label>
          {form.error && <p className="form-error" role="alert">{form.error}</p>}
          <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? 'Opening payment…' : 'Add money'}</button>
          <small>You pay by card on Paystack’s secure page.</small>
        </form>
      </section>
      <History userId={user.id} />
    </div>
  );
}

function History({ userId }) {
  const [page, setPage] = useState(0);
  const history = useLoad(`history-${page}`, (options) => wallet.transactions(userId, page, options));
  const entries = history.data?.content ?? [];

  return (
    <section className="panel">
      <h2>History</h2>
      {history.loading && <Loading label="Loading…" />}
      {history.error && <Problem error={history.error} onRetry={history.reload} />}
      {history.data && !entries.length && <p>Nothing here yet.</p>}
      {entries.length > 0 && (
        <ul className="plain-list">
          {entries.map((entry) => {
            const added = entry.type === 'CREDIT';
            return (
              <li key={entry.id}>
                <div><strong>{entry.description || (added ? 'Money added' : 'Payment')}</strong><small>{formatDate(entry.transactionDate)}</small></div>
                <strong className={added ? 'money-in' : 'money-out'}>{added ? '+' : '−'}{formatNaira(entry.amount)}</strong>
              </li>
            );
          })}
        </ul>
      )}
      {history.data?.totalPages > 1 && <Pager page={page} totalPages={history.data.totalPages} onChange={setPage} />}
    </section>
  );
}
