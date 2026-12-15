import { orders, wallet } from './api.js';

export const PAYMENT_METHODS = [
  { id: 'card', label: 'Card' },
  { id: 'transfer', label: 'Bank transfer' },
  { id: 'ussd', label: 'USSD' },
  { id: 'wallet', label: 'PM wallet' },
];

// Opens Paystack's own secure page. Card and bank details are only ever typed there.
function openPaystack(payment) {
  const url = new URL(payment?.authorizationUrl || '', window.location.origin);
  if (url.protocol !== 'https:' || !(url.hostname === 'paystack.com' || url.hostname.endsWith('.paystack.com'))) {
    throw new Error('The payment page could not be opened. Please try again.');
  }
  window.location.assign(url.href);
}

// Answers true when the order is paid already (wallet), false when the customer is on
// their way to Paystack.
export async function payForOrder(method, { userId, orderId, amount }) {
  if (method === 'wallet') {
    await orders.payFromWallet(orderId);
    return true;
  }
  const callbackUrl = `${window.location.origin}/payment/callback`;
  if (method === 'transfer') openPaystack(await orders.payByTransfer(userId, orderId, amount, callbackUrl));
  else if (method === 'ussd') openPaystack(await orders.payByUssd(userId, orderId, amount, callbackUrl));
  else openPaystack(await orders.payByCard(orderId, callbackUrl));
  return false;
}

export async function addMoneyToWallet(userId, amount) {
  openPaystack(await wallet.addMoney(userId, amount, `${window.location.origin}/wallet/callback`));
}
