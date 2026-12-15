import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  account, cart as cartApi, imageUrl, notifications as notificationsApi, readSession, saved as savedApi, store, writeSession,
} from '../lib/api.js';

const StoreContext = createContext(null);
const GUEST_CART_KEY = 'pm_guest_cart';
export const MAX_QUANTITY = 99;

export const useStore = () => useContext(StoreContext);

function readGuestCart() {
  try {
    const items = JSON.parse(localStorage.getItem(GUEST_CART_KEY));
    return Array.isArray(items) ? items.filter((item) => item?.productId && item.quantity > 0) : [];
  } catch {
    return [];
  }
}

const writeGuestCart = (items) => localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));

// Cart and saved rows carry a nested product; it is missing if the product was deleted.
const fromServerRow = (row) => ({
  productId: row.productId,
  quantity: row.quantity ?? 1,
  name: row.product?.productName || 'This product is no longer available',
  price: Number(row.product?.sellingPrice) || 0,
  image: imageUrl(row.product?.productImage),
  available: Boolean(row.product),
});

const fromProduct = (product, quantity) => ({
  productId: product.id,
  quantity,
  name: product.name,
  price: product.price,
  image: imageUrl(product.images?.[0]),
  available: true,
});

export function StoreProvider({ children }) {
  const [user, setUser] = useState(() => readSession()?.user ?? null);
  const [cartItems, setCartItems] = useState([]);
  const [cartState, setCartState] = useState({ loading: true, error: null });
  const [savedItems, setSavedItems] = useState([]);
  const [categories, setCategories] = useState({ loading: true, error: null, list: [] });
  const [notice, setNotice] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const activeUserId = useRef(user?.id ?? null);
  const userId = user?.id ?? null;
  activeUserId.current = userId;

  const notify = useCallback((message, tone = 'info') => setNotice({ message, tone, id: Date.now() }), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const loadCategories = useCallback(() => {
    setCategories((current) => ({ ...current, loading: true, error: null }));
    store.categories().then(
      (list) => setCategories({ loading: false, error: null, list: list ?? [] }),
      (error) => setCategories({ loading: false, error, list: [] }),
    );
  }, []);
  useEffect(loadCategories, [loadCategories]);

  const signOut = useCallback(() => {
    // Only records the time of signing out, so it never holds the customer up.
    if (readSession()) account.signOut().catch(() => {});
    writeSession(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((changes) => {
    const session = readSession();
    if (!session) return;
    const nextUser = { ...session.user, ...changes };
    writeSession({ ...session, user: nextUser });
    setUser(nextUser);
  }, []);

  useEffect(() => {
    // The session is already invalid here, so the server is not told.
    const onSignedOut = () => {
      writeSession(null);
      setUser(null);
    };
    // Keeps several open tabs in step.
    const onStorage = (event) => {
      if (event.key === 'pm_session' || event.key === null) setUser(readSession()?.user ?? null);
    };
    window.addEventListener('pm:signed-out', onSignedOut);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('pm:signed-out', onSignedOut);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const refreshUnread = useCallback(async () => {
    const owner = activeUserId.current;
    if (!owner) {
      setUnreadCount(0);
      return;
    }
    const stats = await notificationsApi.stats(owner);
    if (activeUserId.current === owner) setUnreadCount(Number(stats?.unreadCount) || 0);
  }, []);

  const refreshCart = useCallback(async () => {
    const owner = activeUserId.current;
    if (!owner) {
      setCartItems(readGuestCart());
      setCartState({ loading: false, error: null });
      return;
    }
    try {
      const rows = await cartApi.list(owner);
      if (activeUserId.current !== owner) return;
      setCartItems((rows ?? []).map(fromServerRow));
      setCartState({ loading: false, error: null });
    } catch (error) {
      if (activeUserId.current === owner) setCartState({ loading: false, error });
    }
  }, []);

  const refreshSaved = useCallback(async () => {
    const owner = activeUserId.current;
    if (!owner) {
      setSavedItems([]);
      return;
    }
    const rows = await savedApi.list(owner);
    if (activeUserId.current === owner) setSavedItems((rows ?? []).map(fromServerRow));
  }, []);

  useEffect(() => {
    setCartItems([]);
    setCartState({ loading: true, error: null });
    refreshCart();
    refreshSaved().catch(() => setSavedItems([]));
  }, [userId, refreshCart, refreshSaved]);

  const signIn = useCallback(async (email, password) => {
    const result = await account.signIn(email.trim(), password);
    const details = result?.userDetails;
    if (!result?.accessToken || !details?.id) throw new Error('Sign in failed. Please try again.');
    const nextUser = {
      id: details.id,
      firstName: details.firstName || '',
      lastName: details.lastName || '',
      email: details.email || '',
      phoneNumber: details.phoneNumber || '',
    };
    writeSession({ token: result.accessToken, user: nextUser });

    // Move anything added before signing in into the account's cart. Items leave the guest
    // cart one by one, so a failure half way neither loses nor doubles anything.
    let waiting = readGuestCart();
    for (const item of [...waiting]) {
      try {
        await cartApi.add(nextUser.id, item.productId, item.quantity);
        waiting = waiting.filter((other) => other.productId !== item.productId);
        writeGuestCart(waiting);
      } catch {
        notify('Some items could not be moved to your account cart.', 'error');
        break;
      }
    }
    setUser(nextUser);
    return nextUser;
  }, [notify]);

  const addToCart = useCallback(async (product, quantity = 1) => {
    if (!userId) {
      const items = readGuestCart();
      const existing = items.find((item) => item.productId === product.id);
      if (existing) existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY);
      else items.push(fromProduct(product, quantity));
      writeGuestCart(items);
    } else {
      await cartApi.add(userId, product.id, quantity);
    }
    await refreshCart();
  }, [userId, refreshCart]);

  const setCartQuantity = useCallback(async (productId, quantity) => {
    const next = Math.min(Math.max(quantity, 1), MAX_QUANTITY);
    if (userId) await cartApi.setQuantity(userId, productId, next);
    else writeGuestCart(readGuestCart().map((item) => (item.productId === productId ? { ...item, quantity: next } : item)));
    await refreshCart();
  }, [userId, refreshCart]);

  const removeFromCart = useCallback(async (productId) => {
    if (userId) await cartApi.remove(userId, productId);
    else writeGuestCart(readGuestCart().filter((item) => item.productId !== productId));
    await refreshCart();
  }, [userId, refreshCart]);

  const toggleSaved = useCallback(async (productId) => {
    if (savedItems.some((item) => item.productId === productId)) await savedApi.remove(userId, productId);
    else await savedApi.add(userId, productId);
    await refreshSaved();
  }, [savedItems, userId, refreshSaved]);

  const value = useMemo(() => ({
    user, signIn, signOut, updateUser,
    unreadCount, refreshUnread,
    cartItems, cartState, refreshCart, addToCart, setCartQuantity, removeFromCart,
    cartCount: cartItems.reduce((total, item) => total + item.quantity, 0),
    cartTotal: cartItems.reduce((total, item) => total + item.price * item.quantity, 0),
    savedItems, toggleSaved,
    categories, loadCategories,
    notice, notify,
  }), [user, signIn, signOut, updateUser, unreadCount, refreshUnread, cartItems, cartState, refreshCart, addToCart, setCartQuantity, removeFromCart,
    savedItems, toggleSaved, categories, loadCategories, notice, notify]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
