import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

export function LogoMark() {
  return (
    <svg className="pm-logo-mark" viewBox="0 0 344 344" role="img" aria-label="PM logo">
      <circle cx="172" cy="172" r="172" fill="#ffffff" />
      <path d="M61 83H103L133 202H282L272 224H116L84 102H66Z" fill="#1267d8" />
      <path d="M154 123C154 114 162 109 172 109H226C235 109 241 113 244 120L221 136H178C166 136 157 132 154 123Z" fill="#1267d8" />
      <path d="M154 132C162 138 171 141 183 141H217C223 141 226 147 222 151L201 169H154Z" fill="#1267d8" />
      <path d="M199 161L253 110C260 103 267 107 267 117V166C267 177 259 181 251 174L234 159L213 178C207 183 202 183 196 178L181 166Z" fill="#ff1017" />
      <circle cx="165" cy="247" r="15" fill="#1267d8" />
      <circle cx="230" cy="247" r="15" fill="#1267d8" />
    </svg>
  );
}

// A picture that falls back to a plain tile when it is missing or fails to load.
export function ProductImage({ src, alt, eager = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return <span className="image-missing" role="img" aria-label={alt}>No photo yet</span>;
  }
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} />;
}

export function Loading({ label = 'Loading…' }) {
  return <p className="state-message" role="status">{label}</p>;
}

export function Problem({ error, onRetry }) {
  return (
    <div className="state-message" role="alert">
      <p>{error?.message || 'Something went wrong. Please try again.'}</p>
      {onRetry && <button className="button-secondary" type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function Empty({ title, children }) {
  return (
    <div className="state-message">
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}

export function SignInNeeded({ from, children }) {
  return (
    <Empty title="Please sign in">
      <p>{children}</p>
      <Link className="button-primary" to="/login" state={{ from }}>Sign in</Link>
    </Empty>
  );
}

export function QuantityPicker({ value, max, onChange, disabled, label }) {
  return (
    <div className="quantity" role="group" aria-label={label}>
      <button type="button" aria-label="One less" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="One more" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function Pager({ page, totalPages, onChange }) {
  return (
    <nav className="pager" aria-label="Pages">
      <button className="button-secondary" type="button" disabled={page <= 0} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page + 1} of {totalPages}</span>
      <button className="button-secondary" type="button" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export function Notice() {
  const { notice } = useStore();
  return (
    <div className="notice-area" aria-live="polite">
      {notice && <p key={notice.id} className={`notice notice--${notice.tone}`}>{notice.message}</p>}
    </div>
  );
}
