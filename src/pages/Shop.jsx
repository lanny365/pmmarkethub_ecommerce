import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.jsx';
import { Empty, Loading, Pager, Problem } from '../components/ui.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { store } from '../lib/api.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

export function Shop() {
  const [params, setParams] = useSearchParams();
  const { categories } = useStore();
  const search = params.get('search') || '';
  const categoryId = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const page = Math.max((parseInt(params.get('page'), 10) || 1) - 1, 0);
  const category = categories.list.find((item) => String(item.id) === categoryId);
  const title = search ? `Results for “${search}”` : category?.name || 'All products';
  useTitle(title);

  const { data, error, loading, reload } = useLoad(
    [search, categoryId, sort, page].join('|'),
    (options) => store.products({ search, categoryId, sort, page, size: 24 }, options),
  );

  // Changing any filter starts again from the first page.
  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next);
  };
  const goToPage = (index) => {
    update({ page: index > 0 ? String(index + 1) : '' });
    window.scrollTo({ top: 0 });
  };

  return (
    <section className="page-section">
      <div className="deals-title-row"><h1>{title}</h1></div>
      <div className="shop-filters">
        <label>
          Category
          <select value={categoryId} onChange={(event) => update({ category: event.target.value })}>
            <option value="">All categories</option>
            {categories.list.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>
          Sort by
          <select value={sort} onChange={(event) => update({ sort: event.target.value === 'newest' ? '' : event.target.value })}>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </label>
        {search && <button className="button-secondary" type="button" onClick={() => update({ search: '' })}>Clear search</button>}
        {data && <span className="result-count">{data.totalElements} product{data.totalElements === 1 ? '' : 's'}</span>}
      </div>

      {loading && <Loading label="Loading products…" />}
      {error && <Problem error={error} onRetry={reload} />}
      {data && !data.content.length && (
        <Empty title="Nothing found">
          <p>Try a different word or another category.</p>
          <button className="button-secondary" type="button" onClick={() => setParams({})}>Show all products</button>
        </Empty>
      )}
      {data?.content.length > 0 && (
        <div className="product-grid">{data.content.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      )}
      {data?.totalPages > 1 && <Pager page={page} totalPages={data.totalPages} onChange={goToPage} />}
    </section>
  );
}
