import { Link } from 'react-router-dom';
import { Empty, Loading, Problem } from '../components/ui.jsx';
import { store } from '../lib/api.js';
import { useLoad, useTitle } from '../lib/useLoad.js';

export function Faqs() {
  useTitle('Help');
  const faqs = useLoad('faqs', store.faqs);
  if (faqs.loading) return <Loading label="Loading…" />;
  if (faqs.error) return <Problem error={faqs.error} onRetry={faqs.reload} />;
  if (!faqs.data?.length) {
    return (
      <Empty title="How can we help?">
        <p>Send our team a message and we will reply in the chat.</p>
        <Link className="button-primary" to="/account/support">Open support chat</Link>
      </Empty>
    );
  }
  return (
    <article className="text-page">
      <h1>Help</h1>
      {faqs.data.map((faq) => (
        <details key={faq.id} className="faq"><summary>{faq.question}</summary><p>{faq.answer}</p></details>
      ))}
      <p className="faq-more">Still need help? <Link className="text-link" to="/account/support">Open support chat</Link></p>
    </article>
  );
}
