import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import appIcon from '../assets/app-icon.png';
import smartHomeHero from '../assets/smart-home-hero.jpg';
import { ProductCard } from '../components/ProductCard.jsx';
import { Empty, Loading, Problem, ProductImage } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { imageUrl, store } from '../lib/api.js';
import { formatNaira } from '../lib/format.js';
import { androidAppUrl, appIsOnPlayStore } from '../lib/settings.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const scrollToSection = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

// `count` products starting at `from`, going round to the beginning when they run out.
const pick = (products, from, count) =>
  Array.from({ length: Math.min(count, products.length) }, (_, index) => products[(from + index) % products.length]);

const cards = (products) => products.map((product) => <ProductCard key={product.id} product={product} />);

export function Home() {
  useTitle('');
  const { categories } = useStore();
  const catalogue = useLoad('home', (options) => store.products({ sort: 'newest', size: 48 }, options));
  const cheapest = useLoad('cheapest', (options) => store.products({ sort: 'price-asc', size: 3 }, options));
  const products = catalogue.data?.content ?? [];
  const fullestFirst = [...categories.list].sort((first, second) => second.productCount - first.productCount);
  const homeCategory = categories.list.find((category) => /home|appliance/i.test(category.name));

  return (
    <>
      <Hero />
      <TopDeals catalogue={catalogue} products={products} />
      {categories.list.length > 0 && <Featured categories={fullestFirst} />}
      {products.length > 0 && (
        <>
          <Daily products={products} />
          <Drops products={products.slice(0, 8)} />
          <TopPicks products={pick(products, 8, 8)} />
          <HomePicks to={homeCategory ? `/shop?category=${homeCategory.id}` : '/shop'} />
          <Member products={pick(products, 16, 3)} />
          <CategoryDeals categories={categories.list} />
        </>
      )}
      {cheapest.data?.content?.length > 0 && <Outlet products={cheapest.data.content} />}
      {androidAppUrl && <GetApp />}
      <Testimonials />
    </>
  );
}

function Hero() {
  const navigate = useNavigate();
  return (
    <section className="deal-hero">
      <div className="hero-copy">
        <div className="deal-badge">PM Smart Home Event</div>
        <h1>Warm up your home with smart furniture</h1>
        <p>Discover connected home essentials, cozy upgrades, fast deals and trusted delivery from PM Market Hub.</p>
        <div className="hero-actions">
          <button type="button" onClick={() => scrollToSection('featured')}>Shop top deals</button>
          <a href="#categories">Explore categories</a>
        </div>
        <div className="hero-points" aria-label="Shopping benefits">
          <button type="button" onClick={() => navigate('/shop')}>Fast delivery</button>
          <button type="button" onClick={() => navigate('/account/identity')}>Buy 50% on credit</button>
          {androidAppUrl && <button type="button" onClick={() => scrollToSection('get-app')}>Download mobile app</button>}
        </div>
      </div>
      <div className="hero-image-panel">
        <img src={smartHomeHero} alt="Warm modern living room with smart home technology" />
        <div className="hero-promo-card">
          <div className="promo-badge">Limited time</div>
          <strong>Save 50%</strong>
          <p>Smart home collection</p>
          <button type="button" className="promo-cta" onClick={() => scrollToSection('home-picks')}>View deal</button>
        </div>
      </div>
    </section>
  );
}

function TopDeals({ catalogue, products }) {
  const { user, categories, loadCategories } = useStore();
  const navigate = useNavigate();
  const track = useRef(null);
  const [cardClosed, setCardClosed] = useState(false);
  const refresh = () => {
    catalogue.reload();
    loadCategories();
  };
  const problem = catalogue.error || categories.error;
  // A category without its own picture borrows one from its newest product.
  const categoryImage = (category) =>
    category.image || products.find((product) => product.categoryId === category.id && product.images?.length)?.images[0];

  return (
    <section className="top-deals-block" id="categories">
      <div className="deals-title-row">
        <h2>Top Deals</h2>
        {products.length > 0 && <span className="api-status api-status--connected">Live catalog</span>}
        <button className="refresh-button" type="button" aria-label="Refresh deals" onClick={refresh}></button>
      </div>
      {!user && !cardClosed && (
        <div className="personal-card personal-animated">
          <div className="personal-content">
            <div className="personal-header">
              <span className="personal-icon" aria-hidden="true"></span>
              <div>
                <strong>Let’s get personal</strong>
                <p>Sign in to save items, track orders and pay in instalments</p>
              </div>
            </div>
            <button type="button" className="personal-signin" onClick={() => navigate('/login')}>Sign In</button>
          </div>
          <button className="close-icon" type="button" aria-label="Close" onClick={() => setCardClosed(true)}></button>
        </div>
      )}
      {catalogue.loading && <Loading label="Loading products…" />}
      {problem && <Problem error={problem} onRetry={refresh} />}
      {catalogue.data && !products.length && <Empty title="No products yet"><p>New products are on the way. Please check back soon.</p></Empty>}
      {categories.list.length > 0 && (
        <div className="quick-categories" aria-label="Product categories">
          <div className="quick-category-track" ref={track}>
            {categories.list.map((category) => (
              <button key={category.id} type="button" onClick={() => navigate(`/shop?category=${category.id}`)}>
                <span className="category-art"><ProductImage src={imageUrl(categoryImage(category))} alt="" /></span>
                <span>{category.name}</span>
              </button>
            ))}
          </div>
          <button className="round-next" type="button" aria-label="More categories" onClick={() => track.current?.parentElement.scrollBy({ left: 260, behavior: 'smooth' })}></button>
        </div>
      )}
    </section>
  );
}

// A row of cards with previous and next buttons.
function Carousel({ className, label, previousClass = '', nextClass = '', children }) {
  const row = useRef(null);
  const scroll = (direction) => {
    const card = row.current?.firstElementChild;
    if (card) row.current.scrollBy({ left: (card.getBoundingClientRect().width + 16) * direction, behavior: 'smooth' });
  };
  return (
    <>
      <button className={`carousel-previous ${previousClass}`} type="button" aria-label={`Previous ${label}`} onClick={() => scroll(-1)}></button>
      <div ref={row} className={className}>{children}</div>
      <button className={`carousel-next ${nextClass}`} type="button" aria-label={`Next ${label}`} onClick={() => scroll(1)}></button>
    </>
  );
}

function Featured({ categories }) {
  const [activeId, setActiveId] = useState(null);
  const active = categories.find((category) => category.id === activeId) ?? categories[0];
  const { data, error, loading, reload } = useLoad(
    `featured-${active.id}`,
    (options) => store.products({ categoryId: active.id, size: 12 }, options),
  );

  return (
    <section className="featured-products section-card" id="featured">
      <div className="tab-row" role="group" aria-label="Product categories">
        {categories.slice(0, 5).map((category) => (
          <button
            key={category.id}
            className={category === active ? 'active' : ''}
            type="button"
            aria-pressed={category === active}
            onClick={() => setActiveId(category.id)}
          >
            {category.name}
          </button>
        ))}
      </div>
      {loading && <Loading label="Loading products…" />}
      {error && <Problem error={error} onRetry={reload} />}
      {data && <Carousel key={active.id} className="product-row" label="products" previousClass="featured-previous">{cards(data.content)}</Carousel>}
    </section>
  );
}

const untilMidnight = () => {
  const now = new Date();
  return Math.max(0, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now);
};

function Daily({ products }) {
  const navigate = useNavigate();
  const [left, setLeft] = useState(untilMidnight);
  useEffect(() => {
    const timer = setInterval(() => setLeft(untilMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Everybody sees the same five, and they change when the clock reaches zero.
  const now = new Date();
  const today = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS);
  const seconds = Math.floor(left / 1000);
  const parts = [['hrs', Math.floor(seconds / 3600)], ['mins', Math.floor(seconds / 60) % 60], ['secs', seconds % 60]];

  return (
    <section className="daily-section section-card" id="daily">
      <aside className="daily-clock">
        <div className="daily-kicker">Today only</div>
        <h2>Deal of the Day</h2>
        <p>Selected essentials, refreshed daily.</p>
        <div className="daily-timer" role="img" aria-label={`New picks in ${parts[0][1]} hours ${parts[1][1]} minutes`}>
          {parts.map(([unit, value]) => <span key={unit}><strong>{String(value).padStart(2, '0')}</strong><small>{unit}</small></span>)}
        </div>
        <button type="button" onClick={() => navigate('/shop')}>Shop all products</button>
      </aside>
      <div className="daily-products">{cards(pick(products, today * 5, 5))}</div>
    </section>
  );
}

function Drops({ products }) {
  const navigate = useNavigate();
  return (
    <section className="drops-section" id="drops">
      <div className="drops-copy">
        <strong>DROPS</strong>
        <p>The newest products in our store, as soon as they arrive.</p>
        <button type="button" onClick={() => navigate('/shop')}>See what’s new</button>
      </div>
      <div className="drops-scroller">
        <Carousel className="drops-row" label="new arrivals" previousClass="drops-previous" nextClass="drops-next">
          {products.map((product) => (
            <article key={product.id}>
              <Link to={`/product/${product.id}`}>
                <div className="drop-media"><ProductImage src={imageUrl(product.images?.[0])} alt="" /></div>
                <div className="drop-info"><span>{formatNaira(product.price)}</span><p>{product.name}</p></div>
              </Link>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

function TopPicks({ products }) {
  const navigate = useNavigate();
  return (
    <section className="top-picks-section" id="top-picks">
      <div className="top-picks-copy">
        <span>From our store</span>
        <h2>Top picks</h2>
        <p>Everyday products for your home, kitchen and work.</p>
        <button type="button" onClick={() => navigate('/shop')}>See more</button>
      </div>
      <div className="top-picks-scroller">
        <Carousel className="top-picks-row" label="top picks" nextClass="top-picks-next">{cards(products)}</Carousel>
      </div>
    </section>
  );
}

function HomePicks({ to }) {
  const navigate = useNavigate();
  return (
    <section className="brand-banner home-picks" id="home-picks">
      <div className="home-picks-media">
        <img
          src="https://images.unsplash.com/photo-1626806819282-2c1dc01a5e0c?auto=format&fit=crop&w=900&q=82"
          alt="Modern front-load washing machine in a laundry room"
          loading="lazy"
        />
      </div>
      <div className="home-picks-content">
        <span>PM Home Picks</span>
        <h2>Upgrade your home with smart appliances</h2>
        <p>Explore home appliances and small essentials selected for dependable performance and everyday value.</p>
        <div className="home-picks-cards" aria-label="Benefits">
          <article><strong>Delivery or pickup</strong><small>You choose at checkout</small></article>
          <article><strong>Flexible pay</strong><small>Buy now, pay over time</small></article>
        </div>
        <button type="button" onClick={() => navigate(to)}>Shop home picks</button>
      </div>
    </section>
  );
}

function Member({ products }) {
  return (
    <section className="member-section section-card" id="member">
      <div className="member-copy">
        <p className="pm-logo">my <strong>PM HUB</strong></p>
        <h2>Buy now, pay in instalments.</h2>
        <p>Complete your identity checks once, then spread the cost daily, weekly or monthly.</p>
        <Link to="/account/identity">Get started</Link>
      </div>
      <div className="member-grid">{cards(products)}</div>
    </section>
  );
}

function CategoryDeals({ categories }) {
  const category = categories.find((item) => /\btvs?\b|television/i.test(item.name))
    ?? categories.find((item) => /electronic/i.test(item.name))
    ?? categories[0];
  const { data } = useLoad(
    `deals-${category?.id}`,
    (options) => (category ? store.products({ categoryId: category.id, size: 5 }, options) : Promise.resolve(null)),
  );
  if (!data?.content?.length) return null;

  return (
    <section className="tv-section" id="tv-deals">
      <div className="tv-heading">
        <h2>DON’T-MISS DEALS <span>ON {category.name.toUpperCase()}</span></h2>
        <Link to={`/shop?category=${category.id}`}>See all</Link>
      </div>
      <div className="product-row">{cards(data.content)}</div>
    </section>
  );
}

function Outlet({ products }) {
  const navigate = useNavigate();
  return (
    <section className="outlet-section" id="outlet">
      <div className="outlet-copy">
        <h2><span>PM</span> Outlet</h2>
        <button type="button" onClick={() => navigate('/shop?sort=price-asc')}>See all low prices</button>
      </div>
      <div className="outlet-grid">{cards(products)}</div>
    </section>
  );
}

function GetApp() {
  return (
    <section className="get-app" id="get-app" aria-labelledby="get-app-title">
      <img src={appIcon} alt="" width="160" height="160" loading="lazy" />
      <div className="get-app-copy">
        <h2 id="get-app-title">Get the PM Market Hub app</h2>
        <p>Shop, pay and follow your orders from your Android phone.</p>
        {appIsOnPlayStore
          ? <a href={androidAppUrl} target="_blank" rel="noreferrer">Get it on Google Play</a>
          : <a href={androidAppUrl}>Download for Android</a>}
        <small>For Android 7.0 or newer</small>
      </div>
      {!appIsOnPlayStore && (
        <div className="get-app-steps">
          <h3>How to install</h3>
          <ol>
            <li>Tap the download button on your Android phone.</li>
            <li>Open the file when the download finishes.</li>
            <li>If your phone asks, allow installs from your browser, then tap Install.</li>
          </ol>
        </div>
      )}
    </section>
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
