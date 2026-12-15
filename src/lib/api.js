const API_ORIGIN = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const SESSION_KEY = 'pm_session';
const STORED_IMAGE_MARKER = '/api/users/customer/image/product/';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    return session?.token && session?.user?.id ? session : null;
  } catch {
    return null;
  }
}

export function writeSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

// The backend reports errors in a few shapes: a message, "failure" plus the reason in
// `response`, or a map of field -> problem.
function errorMessage(body, status) {
  const detail = body?.response ?? body?.data;
  if (detail && typeof detail === 'object') {
    const problems = Object.values(detail).filter((value) => typeof value === 'string');
    if (problems.length) return problems.join(' ');
  }
  if (body?.message && body.message !== 'failure') return body.message;
  if (typeof detail === 'string') return detail;
  if (status >= 500) return 'Our server had a problem. Please try again in a moment.';
  return 'Something went wrong. Please try again.';
}

export async function api(path, { method = 'GET', body, auth = false, signal } = {}) {
  const headers = { Accept: 'application/json' };
  const isFile = body instanceof FormData;
  // The browser sets the type itself for a file upload.
  if (body !== undefined && !isFile) headers['Content-Type'] = 'application/json';

  const token = auth ? readSession()?.token : null;
  if (auth && !token) throw new ApiError('Please sign in to continue.', 401);
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_ORIGIN}/api${path}`, {
      method,
      headers,
      body: body === undefined || isFile ? body : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('We could not reach the store. Check your internet connection and try again.', 0);
  }

  const payload = await response.json().catch(() => null);
  // Some endpoints answer HTTP 200 and put the real result in the body's own status.
  const status = response.ok && Number.isInteger(payload?.status) ? payload.status : response.status;

  if (status === 401 && auth) {
    window.dispatchEvent(new Event('pm:signed-out'));
    throw new ApiError('Your session has ended. Please sign in again.', 401);
  }
  if (status < 200 || status >= 300) throw new ApiError(errorMessage(payload, status), status);
  // A 200 that is not JSON is not our API (a proxy or hosting page): never treat it as data.
  if (payload === null) throw new ApiError('The store returned an unexpected reply. Please try again.', status);

  return payload.data ?? payload.response ?? null;
}

// Product pictures were saved with links to several old servers. They all live behind the
// store image endpoint now, so only the file name matters.
export function imageUrl(stored) {
  if (!stored) return null;
  const marker = stored.indexOf(STORED_IMAGE_MARKER);
  if (marker >= 0) return `${API_ORIGIN}/api/store/images/${stored.slice(marker + STORED_IMAGE_MARKER.length)}`;
  if (stored.startsWith('/api/')) return `${API_ORIGIN}${stored}`;
  return stored.startsWith('https://') ? stored : null;
}

const toQuery = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')).toString();

// For details the customer may not have given yet: "not found" is an empty answer, not a problem.
const optional = (request) => request.catch((error) => {
  if (error.status === 404) return null;
  throw error;
});

export const store = {
  categories: (options) => api('/store/categories', options),
  products: (params, options) => api(`/store/products?${toQuery(params)}`, options),
  product: (id, options) => api(`/store/products/${encodeURIComponent(id)}`, options),
  faqs: (options) => api('/faqs', options),
  testimonials: (options) => api('/testimonials', options),
};

export const account = {
  signIn: (email, password) => api('/users/sign-in', { method: 'POST', body: { email, password } }),
  signUp: (details) => api('/users/sign-up', { method: 'POST', body: details }),
  requestReset: (email) => api('/users/forget-password', { method: 'POST', body: { email } }),
  resetPassword: (details) => api('/users/reset-password', { method: 'POST', body: details }),
  signOut: () => api('/users/sign-out', { method: 'POST', auth: true }),
  profile: (options) => api('/users/profile', { auth: true, ...options }),
  updateProfile: (userId, details) => api(`/users/update-profile/${userId}`, { method: 'PUT', auth: true, body: details }),
  changePassword: (details) => api('/users/change-password', { method: 'POST', auth: true, body: details }),
};

export const addresses = {
  list: (userId, options) => api(`/users/${userId}/addresses`, { auth: true, ...options }),
  add: (userId, address) => api(`/users/${userId}/addresses`, { method: 'POST', auth: true, body: address }),
  update: (userId, id, address) => api(`/users/${userId}/addresses/${id}`, { method: 'PUT', auth: true, body: address }),
  remove: (userId, id) => api(`/users/${userId}/addresses/${id}`, { method: 'DELETE', auth: true }),
};

export const wallet = {
  // Older accounts may not have a wallet yet, so the first visit creates it.
  balance: async (userId, options) => {
    const load = () => api(`/wallet/${userId}/balance`, { auth: true, ...options });
    const found = await optional(load());
    if (found) return found;
    await api(`/wallet/create/${userId}`, { method: 'POST', auth: true });
    return load();
  },
  transactions: (userId, page, options) =>
    api(`/wallet/${userId}/transactions?${toQuery({ page, size: 10 })}`, { auth: true, ...options }),
  addMoney: (userId, amount, callbackUrl) =>
    api('/wallet/add-money', { method: 'POST', auth: true, body: { userId, amount, callbackUrl } }),
  confirmFunding: (reference) => api(`/wallet/verify-funding/${encodeURIComponent(reference)}`, { auth: true }),
};

export const instalments = {
  preview: (details, options) => api('/installments/calculate', { method: 'POST', auth: true, body: details, ...options }),
  create: (details) => api('/installments', { method: 'POST', auth: true, body: details }),
  list: (userId, options) => api(`/installments/user/${userId}`, { auth: true, ...options }),
  get: (planId, options) => api(`/installments/${encodeURIComponent(planId)}`, { auth: true, ...options }),
  payNext: (planId) => api(`/installments/${planId}/pay-next/wallet`, { method: 'POST', auth: true }),
  payAll: (planId) => api(`/installments/${planId}/pay-full/wallet`, { method: 'POST', auth: true }),
};

export const identity = {
  personal: (options) => optional(api('/users/verification/personal-information/me', { auth: true, ...options })),
  savePersonal: (form) => api('/users/verifications/personal-information', { method: 'POST', auth: true, body: form }),
  employment: (options) => optional(api('/users/verification/employment/me', { auth: true, ...options })),
  saveEmployment: (details) =>
    api('/users/verifications/employment-information', { method: 'POST', auth: true, body: details }),
  bank: (options) => optional(api('/users/verification/bank-account/me', { auth: true, ...options })),
  saveBank: (details) => api('/users/bank-details/save-and-update', { method: 'POST', auth: true, body: details }),
  verified: (userId, options) => api(`/verification/user/${userId}/is-verified`, { auth: true, ...options }),
  checkBvn: (details) => api('/verification/bvn', { method: 'POST', auth: true, body: details }),
  checkNin: (details) => api('/verification/nin', { method: 'POST', auth: true, body: details }),
  terms: (options) => api('/users/verification/payment-terms/me', { auth: true, ...options }),
  acceptTerms: (userId) =>
    api(`/users/verification/${userId}/accept-terms`, { method: 'POST', auth: true, body: { termsVersion: 'v1.0' } }),
};

export const notifications = {
  list: (userId, page, options) => api(`/notifications/user/${userId}?${toQuery({ page, size: 15 })}`, { auth: true, ...options }),
  stats: (userId) => api(`/notifications/user/${userId}/stats`, { auth: true }),
  read: (id) => api(`/notifications/${id}/read`, { method: 'PUT', auth: true }),
  readAll: (userId) => api(`/notifications/user/${userId}/read-all`, { method: 'PUT', auth: true }),
  remove: (id) => api(`/notifications/${id}`, { method: 'DELETE', auth: true }),
};

export const support = {
  messages: (options) => api('/support/chats/mine/messages', { auth: true, ...options }),
  send: (message) => api('/support/chats/mine/messages', { method: 'POST', auth: true, body: { message } }),
};

export const cart = {
  list: (userId) => api(`/cart/${userId}`, { auth: true }),
  add: (userId, productId, quantity) =>
    api('/cart/add', { method: 'POST', auth: true, body: { userId, productId, quantity } }),
  setQuantity: (userId, productId, quantity) =>
    api(`/cart/${userId}/items/${productId}`, { method: 'PUT', auth: true, body: { quantity } }),
  remove: (userId, productId) => api(`/cart/${userId}/items/${productId}`, { method: 'DELETE', auth: true }),
};

export const saved = {
  list: (userId) => api(`/users/wish-lists/${userId}`, { auth: true }),
  add: (userId, productId) => api('/users/wish-lists', { method: 'POST', auth: true, body: { userId, productId } }),
  remove: (userId, productId) =>
    api(`/users/wish-lists/${userId}/products/${productId}`, { method: 'DELETE', auth: true }),
};

export const places = {
  states: (options) => api('/states', { auth: true, ...options }),
  lgas: (stateId, options) => api(`/states/${stateId}/lgas`, { auth: true, ...options }),
  branches: (options) => api('/branches', { auth: true, ...options }),
};

export const orders = {
  deliveryQuote: (details, options) =>
    api('/checkout/calculate-delivery-fee', { method: 'POST', auth: true, body: details, ...options }),
  place: (details) => api('/orders/checkout', { method: 'POST', auth: true, body: details }),
  payByCard: (orderId, callbackUrl) =>
    api(`/orders/${orderId}/pay/card?${toQuery({ callbackUrl })}`, { method: 'POST', auth: true }),
  // The server charges its own figure for the order. `amount` is only there because the
  // endpoint requires one.
  payByTransfer: (userId, orderId, amount, callbackUrl) =>
    api('/payments/bank-transfer/initialize', { method: 'POST', auth: true, body: { userId, orderId, amount, callbackUrl } }),
  payByUssd: (userId, orderId, amount, callbackUrl) =>
    api('/payments/bank/initialize', { method: 'POST', auth: true, body: { userId, orderId, amount, callbackUrl } }),
  payFromWallet: (orderId) => api(`/orders/${orderId}/pay/wallet`, { method: 'POST', auth: true }),
  invoice: (orderId, options) => api(`/orders/${encodeURIComponent(orderId)}/invoice`, { auth: true, ...options }),
  verifyPayment: (reference) => api(`/payments/verify/${encodeURIComponent(reference)}`, { auth: true }),
  list: (userId, page, options) => api(`/orders/user/${userId}?${toQuery({ page, size: 10 })}`, { auth: true, ...options }),
  get: (orderId, options) => api(`/orders/${encodeURIComponent(orderId)}`, { auth: true, ...options }),
  tracking: (orderId, options) => api(`/orders/${encodeURIComponent(orderId)}/tracking`, { auth: true, ...options }),
  cancel: (orderId, reason) => api(`/orders/${orderId}/cancel`, { method: 'PUT', auth: true, body: { reason } }),
};
