import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loading, Pager, Problem } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { notifications } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import { useLoad, useTitle } from '../../lib/useLoad.js';

export function Notifications() {
  useTitle('Notifications');
  const { user, unreadCount, refreshUnread, notify } = useStore();
  const [page, setPage] = useState(0);
  const list = useLoad(`notifications-${page}`, (options) => notifications.list(user.id, page, options));
  const items = list.data?.content ?? [];

  const change = async (request) => {
    try {
      await request();
      list.reload();
      await refreshUnread();
    } catch (error) {
      notify(error.message, 'error');
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h1>Notifications</h1>
        {unreadCount > 0 && <button className="link-button" type="button" onClick={() => change(() => notifications.readAll(user.id))}>Mark all as read</button>}
      </div>
      {list.loading && <Loading label="Loading your notifications…" />}
      {list.error && <Problem error={list.error} onRetry={list.reload} />}
      {list.data && !items.length && <p>You have no notifications.</p>}
      {items.length > 0 && (
        <ul className="plain-list">
          {items.map((item) => (
            <li key={item.id} className={item.status === 'UNREAD' ? 'unread' : ''}>
              <div>
                <strong>{item.title}</strong>
                <span>{item.message}</span>
                <small>{formatDate(item.createdAt)}</small>
              </div>
              <div className="row-actions">
                {item.relatedEntityType === 'ORDER' && item.relatedEntityId && <Link className="text-link" to={`/orders/${item.relatedEntityId}`}>View order</Link>}
                {item.status === 'UNREAD' && <button className="link-button" type="button" onClick={() => change(() => notifications.read(item.id))}>Mark as read</button>}
                <button className="link-button" type="button" aria-label={`Delete ${item.title}`} onClick={() => change(() => notifications.remove(item.id))}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.data?.totalPages > 1 && <Pager page={page} totalPages={list.data.totalPages} onChange={setPage} />}
    </section>
  );
}
