import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSaveToggle } from '../components/ProductCard.jsx';
import { Empty, Loading, Problem, ProductImage, QuantityPicker } from '../components/ui.jsx';
import { MAX_QUANTITY, useStore } from '../context/StoreContext.jsx';
import { imageUrl, store } from '../lib/api.js';
import { formatNaira } from '../lib/format.js';
import { rememberProduct } from '../lib/recent.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

export function Product() {
  const { productId } = useParams();
  const { addToCart, notify } = useStore();
  const { isSaved, toggle } = useSaveToggle();
  const validId = /^\d+$/.test(productId);
  const { data: product, error, loading, reload } = useLoad(
    productId,
    (options) => (validId ? store.product(productId, options) : Promise.resolve(null)),
  );
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  useTitle(product?.name || 'Product');

  useEffect(() => {
    setImageIndex(0);
    setQuantity(1);
  }, [productId]);
  useEffect(() => {
    if (product) rememberProduct(product);
  }, [product]);

  if (loading) return <Loading label="Loading product…" />;
  if (error && error.status !== 404) return <Problem error={error} onRetry={reload} />;
  if (!product) {
    return (
      <Empty title="Product not found">
        <p>It may have been removed from the store.</p>
        <Link className="button-primary" to="/shop">Browse products</Link>
      </Empty>
    );
  }

  const images = (product.images ?? []).map(imageUrl).filter(Boolean);
  const saved = isSaved(product.id);
  const add = async () => {
    setAdding(true);
    try {
      await addToCart(product, quantity);
      notify(`${product.name} added to your cart.`);
    } catch (problem) {
      notify(problem.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        {product.categoryId && <Link to={`/shop?category=${product.categoryId}`}>{product.categoryName}</Link>}
        <span aria-current="page">{product.name}</span>
      </nav>
      <article className="product-page">
        <div>
          <div className="product-page-image"><ProductImage src={images[imageIndex]} alt={product.name} eager /></div>
          {images.length > 1 && (
            <div className="product-thumbs">
              {images.map((image, index) => (
                <button key={image} type="button" className={index === imageIndex ? 'active' : ''} aria-label={`Show photo ${index + 1}`} aria-pressed={index === imageIndex} onClick={() => setImageIndex(index)}>
                  <ProductImage src={image} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-page-info">
          {product.brand && <span>{product.brand}</span>}
          <h1>{product.name}</h1>
          <strong className="product-page-price">{formatNaira(product.price)}</strong>
          <div className="product-page-actions">
            <QuantityPicker label="Quantity" value={quantity} max={MAX_QUANTITY} onChange={setQuantity} />
            <button className="button-primary" type="button" disabled={adding} onClick={add}>{adding ? 'Adding…' : 'Add to cart'}</button>
            <button className="button-secondary" type="button" aria-pressed={saved} onClick={() => toggle(product.id)}>{saved ? 'Saved' : 'Save for later'}</button>
          </div>
          {product.description && (
            <>
              <h2>About this product</h2>
              <p className="product-description">{product.description}</p>
            </>
          )}
        </div>
      </article>
    </>
  );
}
