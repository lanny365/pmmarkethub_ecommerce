const wholeNaira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });
const nairaAndKobo = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' });

export const formatNaira = (value) => {
  const amount = Math.round((Number(value) || 0) * 100) / 100;
  return (Number.isInteger(amount) ? wholeNaira : nairaAndKobo).format(amount);
};

export const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '';
};

const STATUS_LABELS = {
  PENDING: 'Awaiting payment',
  PAYMENT_CONFIRMED: 'Payment confirmed',
  APPROVED: 'Approved',
  PROCESSING: 'Being prepared',
  ASSIGNED_TO_RIDER: 'With our rider',
  SHIPPED: 'Shipped',
  IN_TRANSIT: 'On the way',
  DELIVERED: 'Delivered',
  CANCELLATION_REQUESTED: 'Cancellation requested',
  PENDING_CANCELLATION_APPROVAL: 'Cancellation in review',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
  FAILED: 'Failed',
};

const orderStatusLabel = (status) => STATUS_LABELS[status] || 'In progress';

// An instalment order stays PENDING while it is being paid off; paidAt says its first
// payment has been received.
const firstPaymentMade = (order) => order.paymentType === 'INSTALLMENT' && Boolean(order.paidAt);

export const canPayOnline = (order) => order.orderStatus === 'PENDING' && !order.isPaid && !firstPaymentMade(order);

export const orderLabel = (order) =>
  order.orderStatus === 'PENDING' && firstPaymentMade(order) ? 'Paying in instalments' : orderStatusLabel(order.orderStatus);

// Date only, for due dates such as "2026-12-31" that have no time of day.
export const formatDay = (value) => {
  const date = value ? new Date(`${String(value).slice(0, 10)}T00:00:00`) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
};
