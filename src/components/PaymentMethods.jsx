import { Link } from 'react-router-dom';
import { wallet } from '../lib/api.js';
import { formatNaira } from '../lib/format.js';
import { PAYMENT_METHODS } from '../lib/payment.js';
import { useLoad } from '../lib/useLoad.js';

export function PaymentMethods({ userId, amount, value, onChange }) {
  const balance = useLoad(`balance-${userId}`, (options) => wallet.balance(userId, options));
  const available = Number(balance.data?.balance) || 0;

  return (
    <fieldset className="pay-methods">
      <legend>Pay with</legend>
      {PAYMENT_METHODS.map((method) => (
        <label key={method.id}>
          <input type="radio" name="payment-method" value={method.id} checked={value === method.id} onChange={() => onChange(method.id)} />
          <span>{method.label}</span>
          {method.id === 'wallet' && (
            <small>{balance.loading ? 'Loading…' : balance.error ? 'Balance unavailable' : formatNaira(available)}</small>
          )}
        </label>
      ))}
      {value === 'wallet' && balance.data && available < amount && (
        <p className="form-error">Your wallet does not have enough money. <Link to="/account/wallet">Add money</Link></p>
      )}
    </fieldset>
  );
}

export const paymentNote = (method) => (method === 'wallet'
  ? 'The amount is taken from your PM wallet straight away.'
  : 'You will finish paying on Paystack’s secure page. We never see your card or bank details.');
