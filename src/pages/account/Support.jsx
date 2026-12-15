import { useCallback, useEffect, useRef, useState } from 'react';
import { Loading, Problem } from '../../components/ui.jsx';
import { support } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import { useForm } from '../../lib/useForm.js';
import { useTitle } from '../../lib/useLoad.js';

const CHECK_EVERY_MS = 10000;

export function Support() {
  useTitle('Support chat');
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState(null);
  const chat = useRef(null);

  const refresh = useCallback(async () => {
    try {
      setMessages((await support.messages()) ?? []);
      setError(null);
    } catch (problem) {
      setError(problem);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => !document.hidden && refresh(), CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const count = messages?.length ?? 0;
  useEffect(() => {
    if (count) chat.current?.scrollTo({ top: chat.current.scrollHeight });
  }, [count]);

  const form = useForm({ message: '' }, async ({ message }) => {
    if (!message.trim()) return;
    await support.send(message.trim());
    form.setValues({ message: '' });
    await refresh();
  });

  return (
    <section className="panel">
      <h1>Support chat</h1>
      {!messages && !error && <Loading label="Opening your chat…" />}
      {!messages && error && <Problem error={error} onRetry={refresh} />}
      {messages && (
        <>
          <div className="chat" ref={chat} aria-live="polite">
            {!count && <p>Send us a message and our team will reply here.</p>}
            {messages.map((item) => {
              const mine = item.sender === 'CUSTOMER';
              return (
                <div key={item.id} className={mine ? 'chat-mine' : 'chat-theirs'}>
                  <p>{item.message}</p>
                  <small>{mine ? 'You' : 'PM Market Hub'}, {formatDate(item.sentAt)}</small>
                </div>
              );
            })}
          </div>
          <form className="form" onSubmit={form.onSubmit}>
            <label>Your message<textarea required rows={3} maxLength={2000} {...form.field('message')} /></label>
            {form.error && <p className="form-error" role="alert">{form.error}</p>}
            <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? 'Sending…' : 'Send'}</button>
          </form>
        </>
      )}
    </section>
  );
}
