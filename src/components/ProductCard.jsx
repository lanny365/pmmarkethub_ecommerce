import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { imageUrl } from '../lib/api.js';
import { formatNaira } from '../lib/format.js';
import { ProductImage } from './ui.jsx';

export function useSaveToggle() {
  const { user, savedItems, toggleSaved, notify } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  return {
    isSaved: (productId) => savedItems.some((item) => item.productId === productId),
    toggle: async (productId) => {
      if (!user) {
        navigate('/login', { state: { from: location.pathname + location.search } });
        return;
      }
      try {
        await toggleSaved(productId);
      } catch (error) {
        notify(error.message, 'error');
      }
    },
  };
}

export function ProductCard({ product }) {
  const { addToCart, notify } = useStore();
  const { isSaved, toggle } = useSaveToggle();
  const [adding, setAdding] = useState(false);
  const saved = isSaved(product.id);

  const add = async () => {
    setAdding(true);
    try {
      await addToCart(product);
      notify(`${product.name} added to your cart.`);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-card product-card--photo">
      <button
        className={`heart${saved ? ' saved' : ''}`}
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${product.name} from saved items` : `Save ${product.name}`}
        onClick={() => toggle(product.id)}
      ></button>
      <Link className="product-media" to={`/product/${product.id}`} tabIndex={-1} aria-hidden="true">
        <ProductImage src={imageUrl(product.images?.[0])} alt={product.name} />
      </Link>
      <div className="product-info">
        {product.categoryName && <small className="product-category">{product.categoryName}</small>}
        <h3><Link to={`/product/${product.id}`}>{product.name}</Link></h3>
        <div className="price-stack"><strong>{formatNaira(product.price)}</strong></div>
      </div>
      <div className="card-action">
        <button type="button" disabled={adding} onClick={add} aria-label={`Add ${product.name} to cart`}>
          {adding ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
