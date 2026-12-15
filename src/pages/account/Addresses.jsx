import { useState } from 'react';
import { Loading, Problem } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { addresses } from '../../lib/api.js';
import { useForm } from '../../lib/useForm.js';
import { useLoad, useTitle } from '../../lib/useLoad.js';

const TYPES = { HOME: 'Home', OFFICE: 'Office', FAMILY: 'Family' };

export function Addresses() {
  useTitle('Your addresses');
  const { user, notify } = useStore();
  const list = useLoad('addresses', (options) => addresses.list(user.id, options));
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [savedCount, setSavedCount] = useState(0);

  const remove = async (id) => {
    setRemoving(id);
    try {
      await addresses.remove(user.id, id);
      if (editing?.id === id) setEditing(null);
      list.reload();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setRemoving(null);
    }
  };

  return (
    <section className="panel">
      <h1>Your addresses</h1>
      <p>Saved addresses are suggested when you check out.</p>
      {list.loading && <Loading label="Loading your addresses…" />}
      {list.error && <Problem error={list.error} onRetry={list.reload} />}
      {list.data?.length > 0 && (
        <ul className="plain-list">
          {list.data.map((address) => (
            <li key={address.id}>
              <div><strong>{TYPES[address.addressType] || 'Address'}</strong><span>{address.address}</span></div>
              <div className="row-actions">
                <button className="link-button" type="button" onClick={() => setEditing(address)}>Edit</button>
                <button className="link-button" type="button" disabled={removing === address.id} onClick={() => remove(address.id)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AddressForm
        key={editing ? `edit-${editing.id}` : `new-${savedCount}`}
        address={editing}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          setSavedCount((count) => count + 1);
          list.reload();
          notify('Address saved.');
        }}
      />
    </section>
  );
}

function AddressForm({ address, onSaved, onCancel }) {
  const { user } = useStore();
  const form = useForm({ addressType: address?.addressType || 'HOME', address: address?.address || '' }, async (values) => {
    const details = { ...values, address: values.address.trim() };
    if (address) await addresses.update(user.id, address.id, details);
    else await addresses.add(user.id, details);
    onSaved();
  });

  return (
    <form className="form" onSubmit={form.onSubmit}>
      <h2>{address ? 'Edit address' : 'Add an address'}</h2>
      <label>
        Type
        <select {...form.field('addressType')}>
          {Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>Address<input required minLength={5} maxLength={500} placeholder="House number, street, nearest landmark" {...form.field('address')} /></label>
      {form.error && <p className="form-error" role="alert">{form.error}</p>}
      <div className="row-actions">
        <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? 'Saving…' : 'Save address'}</button>
        {address && <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
