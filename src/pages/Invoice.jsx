import { Link, useParams } from 'react-router-dom';
import { Empty, Loading, Problem, SignInNeeded } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { orders } from '../lib/api.js';
import { formatDay, formatNaira } from '../lib/format.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

export function Invoice() {
  const { orderId } = useParams();
  const { user } = useStore();
  if (!user) return <SignInNeeded from={`/orders/${orderId}/invoice`}>Sign in to see this invoice.</SignInNeeded>;
  return <InvoiceView orderId={orderId} />;
}

function InvoiceView({ orderId }) {
  useTitle('Invoice');
  const { data: invoice, error, loading, reload } = useLoad(orderId, (options) => orders.invoice(orderId, options));
  if (loading) return <Loading label="Loading your invoice…" />;
  if (error) {
    return [400, 403, 404].includes(error.status)
      ? <Empty title="No invoice for this order"><Link className="button-primary" to="/orders">My orders</Link></Empty>
      : <Problem error={error} onRetry={reload} />;
  }
  const { company, customer } = invoice;

  return (
    <article className="text-page invoice">
      <div className="panel-head no-print">
        <Link className="text-link" to={`/orders/${orderId}`}>Back to order</Link>
        <button className="button-primary" type="button" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <div className="invoice-parties">
        <div><strong>{company?.name}</strong><span>{company?.address}</span></div>
        <div><h1>{invoice.documentType || 'Invoice'}</h1><span>{invoice.documentNo}</span><span>{formatDay(invoice.saleDate || invoice.issuedAt)}</span></div>
      </div>
      <div className="invoice-parties">
        <div><small>For</small><strong>{customer?.name}</strong><span>{customer?.address}</span><span>{customer?.phone}</span></div>
      </div>
      <div className="table-scroll">
        <table className="schedule">
          <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
          <tbody>
            {(invoice.items ?? []).map((item, index) => (
              <tr key={index}><td>{item.description}</td><td>{item.quantity}</td><td>{formatNaira(item.unitPrice)}</td><td>{formatNaira(item.amount)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="invoice-totals">
        <p className="summary-row"><span>Items</span><strong>{formatNaira(invoice.subtotal)}</strong></p>
        {(invoice.charges ?? []).map((charge) => <p className="summary-row" key={charge.label}><span>{charge.label}</span><strong>{formatNaira(charge.amount)}</strong></p>)}
        <p className="summary-row summary-row--total"><span>Total</span><strong>{formatNaira(invoice.total)}</strong></p>
        <p className="summary-row"><span>Paid</span><strong>{formatNaira(invoice.amountPaid)}</strong></p>
        {Number(invoice.balance) > 0 && <p className="summary-row"><span>Left to pay</span><strong>{formatNaira(invoice.balance)}</strong></p>}
      </div>
      {invoice.amountInWords && <p>{invoice.amountInWords}</p>}
      {(invoice.notes ?? []).map((note) => <p key={note}>{note}</p>)}
    </article>
  );
}
