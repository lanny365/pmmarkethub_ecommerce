import { Link } from 'react-router-dom';
import smartHomeHero from '../assets/smart-home-hero.jpg';
import { ProductCard } from '../components/ProductCard.jsx';
import { Empty, Loading, Problem, ProductImage } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { imageUrl, store } from '../lib/api.js';
import { formatNaira } from '../lib/format.js';
import { androidAppUrl } from '../lib/settings.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

export function Home() {
  useTitle('');
  const { categories, loadCategories } = useStore();
  const newest = useLoad('newest', (options) => store.products({ sort: 'newest', size: 8 }, options));
  const products = newest.data?.content ?? [];
  const latest = products[0];

  return (
    <>
      <section className="deal-hero">
        <div className="hero-copy">
          <h1>Everything for your home, delivered to you</h1>
          <p>Gadgets, electronics and home appliances from PM Market Hub. Order online, then choose delivery or pickup.</p>
          <div className="hero-actions">
            <Link className="hero-button" to="/shop">Shop all products</Link>
            <a href="#categories">Browse categories</a>
          </div>
        </div>
        <div className="hero-image-panel">
          <img src={smartHomeHero} alt="Warm, modern living room" />
          {latest && (
            <div className="hero-promo-card">
              <div className="promo-badge">Just added</div>
              <p>{latest.name}</p>
              <strong>{formatNaira(latest.price)}</strong>
              <Link className="promo-cta" to={`/product/${latest.id}`}>View product</Link>
            </div>
          )}
        </div>
      </section>

      <section className="page-section" id="categories" aria-labelledby="categories-title">
        <div className="deals-title-row"><h2 id="categories-title">Shop by category</h2></div>
        {categories.loading && <Loading label="Loading categories…" />}
        {categories.error && <Problem error={categories.error} onRetry={loadCategories} />}
        {!categories.loading && !categories.error && (
          <div className="category-grid">
            {categories.list.map((category) => (
              <Link key={category.id} to={`/shop?category=${category.id}`}>
                <span className="category-art"><ProductImage src={imageUrl(category.image)} alt="" /></span>
                <strong>{category.name}</strong>
                <small>{category.productCount} product{category.productCount === 1 ? '' : 's'}</small>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="page-section" aria-labelledby="new-title">
        <div className="deals-title-row">
          <h2 id="new-title">New arrivals</h2>
          <Link className="text-link" to="/shop">See all</Link>
        </div>
        {newest.loading && <Loading label="Loading products…" />}
        {newest.error && <Problem error={newest.error} onRetry={newest.reload} />}
        {newest.data && (products.length
          ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          : <Empty title="No products yet"><p>New products are on the way. Please check back soon.</p></Empty>)}
      </section>

      {categories.list.slice(0, 3).map((category) => <CategoryRow key={category.id} category={category} />)}

      <Testimonials />

      <section className="app-banner">
        <div>
          <h2>Prefer to pay in instalments?</h2>
          <p>Pay daily, weekly or monthly. Complete your identity checks once, then choose instalments at checkout.</p>
        </div>
        <div className="row-actions">
          <Link className="button-primary" to="/account/identity">Get started</Link>
          {androidAppUrl && <a className="button-secondary" href={androidAppUrl} target="_blank" rel="noreferrer">Get the Android app</a>}
        </div>
      </section>
    </>
  );
}

function Testimonials() {
  const { data } = useLoad('testimonials', store.testimonials);
  if (!data?.length) return null;

  return (
    <section className="page-section" aria-labelledby="testimonials-title">
      <div className="deals-title-row"><h2 id="testimonials-title">What our customers say</h2></div>
      <div className="testimonials">
        {data.slice(0, 3).map((item) => (
          <figure key={item.id}><blockquote>{item.testimonial}</blockquote><figcaption>{item.name}</figcaption></figure>
        ))}
      </div>
    </section>
  );
}

function CategoryRow({ category }) {
  const { data } = useLoad(`category-${category.id}`, (options) => store.products({ categoryId: category.id, size: 4 }, options));
  if (!data?.content?.length) return null;

  return (
    <section className="page-section" aria-label={category.name}>
      <div className="deals-title-row">
        <h2>{category.name}</h2>
        <Link className="text-link" to={`/shop?category=${category.id}`}>See all</Link>
      </div>
      <div className="product-grid">{data.content.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </section>
  );
}
