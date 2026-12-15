import { Loading, Problem } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { account } from '../../lib/api.js';
import { useForm } from '../../lib/useForm.js';
import { useLoad, useTitle } from '../../lib/useLoad.js';
import { PASSWORD_HELP, STRONG_PASSWORD } from '../Auth.jsx';

export function Profile() {
  useTitle('Your profile');
  const profile = useLoad('profile', account.profile);
  if (profile.loading) return <Loading label="Loading your profile…" />;
  if (profile.error) return <Problem error={profile.error} onRetry={profile.reload} />;
  return (
    <div className="stack">
      <Details profile={profile.data} />
      <Password />
    </div>
  );
}

function Details({ profile }) {
  const { user, updateUser, notify } = useStore();
  const form = useForm(
    {
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      phoneNumber: profile.phoneNumber || '',
      address: profile.address || '',
    },
    async (values) => {
      const details = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value.trim()]));
      await account.updateProfile(user.id, details);
      updateUser({ firstName: details.firstName, lastName: details.lastName, phoneNumber: details.phoneNumber });
      notify('Your profile has been saved.');
    },
  );

  return (
    <section className="panel">
      <h1>Your profile</h1>
      <form className="form" onSubmit={form.onSubmit}>
        <div className="form-pair">
          <label>First name<input required maxLength={60} autoComplete="given-name" {...form.field('firstName')} /></label>
          <label>Last name<input required maxLength={60} autoComplete="family-name" {...form.field('lastName')} /></label>
        </div>
        <label>Email<input type="email" value={profile.email || ''} disabled /></label>
        <label>Phone number<input type="tel" required pattern="[+0-9][0-9 \-]{9,16}" title="Enter a valid phone number" autoComplete="tel" {...form.field('phoneNumber')} /></label>
        <label>Home address (optional)<input maxLength={250} autoComplete="street-address" {...form.field('address')} /></label>
        {form.error && <p className="form-error" role="alert">{form.error}</p>}
        <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? 'Saving…' : 'Save profile'}</button>
      </form>
    </section>
  );
}

const emptyPasswords = { currentPassword: '', newPassword: '', confirmPassword: '' };

function Password() {
  const { notify } = useStore();
  const form = useForm(emptyPasswords, async (values) => {
    if (!STRONG_PASSWORD.test(values.newPassword)) throw new Error(`Choose a stronger password. ${PASSWORD_HELP}`);
    if (values.newPassword !== values.confirmPassword) throw new Error('The two new passwords are not the same.');
    await account.changePassword(values);
    form.setValues(emptyPasswords);
    notify('Your password has been changed.');
  });

  return (
    <section className="panel">
      <h2>Change password</h2>
      <form className="form" onSubmit={form.onSubmit}>
        <label>Current password<input type="password" required autoComplete="current-password" {...form.field('currentPassword')} /></label>
        <label>New password<input type="password" required autoComplete="new-password" {...form.field('newPassword')} /></label>
        <small>{PASSWORD_HELP}</small>
        <label>Repeat new password<input type="password" required autoComplete="new-password" {...form.field('confirmPassword')} /></label>
        {form.error && <p className="form-error" role="alert">{form.error}</p>}
        <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? 'Changing…' : 'Change password'}</button>
      </form>
    </section>
  );
}
