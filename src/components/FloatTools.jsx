import { Link, useNavigate } from 'react-router-dom';

export function FloatTools() {
  const navigate = useNavigate();
  return (
    <>
      <aside className="float-tools" aria-label="Shortcuts">
        <button type="button" aria-label="Help" title="Help" onClick={() => navigate('/help')}></button>
        <button type="button" aria-label="Home picks" title="Home picks" onClick={() => navigate('/#home-picks')}></button>
        <button type="button" aria-label="New arrivals" title="New arrivals" onClick={() => navigate('/#drops')}></button>
      </aside>
      <Link className="chat-bubble" to="/account/support" aria-label="Chat with support" title="Chat with support"></Link>
    </>
  );
}
