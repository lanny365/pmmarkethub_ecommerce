const KEY = 'pm_recent';
const LIMIT = 12;

export function recentProducts() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberProduct({ id, name, price, categoryName, images }) {
  const others = recentProducts().filter((product) => product.id !== id);
  const product = { id, name, price, categoryName, images: images?.slice(0, 1) };
  localStorage.setItem(KEY, JSON.stringify([product, ...others].slice(0, LIMIT)));
}
