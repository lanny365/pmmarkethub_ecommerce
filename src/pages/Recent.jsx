import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.jsx';
import { Empty } from '../components/ui.jsx';
import { recentProducts } from '../lib/recent.js';
import { useTitle } from '../lib/useLoad.js';

export function Recent() {
  useTitle('Recently viewed');
  const products = recentProducts();
  if (!products.length) {
    return (
      <Empty title="Nothing viewed yet">
        <p>Products you open will show up here.</p>
        <Link className="button-primary" to="/shop">Start shopping</Link>
      </Empty>
    );
  }
  return (
    <section className="page-section">
      <div className="deals-title-row"><h1>Recently viewed</h1></div>
      <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </section>
  );
}
