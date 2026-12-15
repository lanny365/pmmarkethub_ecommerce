import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { account } from '../lib/api.js';
import { useForm } from '../lib/useForm.js';
import { useTitle } from '../lib/useLoad.js';

export const PASSWORD_HELP = 'At least 8 characters, with a capital letter, a small letter, a number and one of @ # $ % ^ & + = ! * ( )';
// Same rule as the backend's StrongPasswordValidator.
export const STRONG_PASSWORD = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!*()]).{8,}$/;

// Only ever return to a page of this site after signing in.
const returnPath = (location) => {
  const from = location.state?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';
};

function AuthCard({ title, intro, form, button, busyLabel, children, footer }) {
  return (
    <section className="auth-card">
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
      <form className="form" onSubmit={form.onSubmit}>
        {children}
        {form.error && <p className="form-error" role="alert">{form.error}</p>}
        <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? busyLabel : button}</button>
      </form>
      <div className="auth-links">{footer}</div>
    </section>
  );
}

export function Login() {
  useTitle('Sign in');
  const { user, signIn } = useStore();
  const location = useLocation();
  const form = useForm({ email: '', password: '' }, ({ email, password }) => signIn(email, password));

  if (user) return <Navigate to={returnPath(location)} replace />;
  return (
    <AuthCard
      title="Sign in"
      intro={location.state?.message || 'Use the same email and password as the PM Market Hub app.'}
      form={form}
      button="Sign in"
      busyLabel="Signing in…"
      footer={
        <>
          <Link to="/forgot-password">Forgot your password?</Link>
          <Link to="/register" state={{ from: location.state?.from }}>Create an account</Link>
        </>
      }
    >
      <label>Email<input type="email" autoComplete="email" required {...form.field('email')} /></label>
      <label>Password<input type="password" autoComplete="current-password" required {...form.field('password')} /></label>
    </AuthCard>
  );
}

export function Register() {
  useTitle('Create an account');
  const { user, signIn } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const form = useForm(
    { firstName: '', lastName: '', email: '', phoneNumber: '', password: '' },
    async (values) => {
      if (!STRONG_PASSWORD.test(values.password)) throw new Error(`Choose a stronger password. ${PASSWORD_HELP}.`);
      const details = {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber.replace(/[\s-]/g, ''),
        password: values.password,
      };
      await account.signUp(details);
      try {
        await signIn(details.email, details.password);
      } catch {
        navigate('/login', { state: { from: location.state?.from, message: 'Your account is ready. Please sign in.' } });
      }
    },
  );

  if (user) return <Navigate to={returnPath(location)} replace />;
  return (
    <AuthCard
      title="Create an account"
      form={form}
      button="Create account"
      busyLabel="Creating your account…"
      footer={<Link to="/login" state={{ from: location.state?.from }}>Already have an account? Sign in</Link>}
    >
      <div className="form-pair">
        <label>First name<input autoComplete="given-name" required maxLength={60} {...form.field('firstName')} /></label>
        <label>Last name<input autoComplete="family-name" required maxLength={60} {...form.field('lastName')} /></label>
      </div>
      <label>Email<input type="email" autoComplete="email" required {...form.field('email')} /></label>
      <label>Phone number<input type="tel" autoComplete="tel" required pattern="[+0-9][0-9 \-]{9,16}" title="Enter a valid phone number" {...form.field('phoneNumber')} /></label>
      <label>Password<input type="password" autoComplete="new-password" required aria-describedby="password-help" {...form.field('password')} /></label>
      <small id="password-help">{PASSWORD_HELP}.</small>
      <small>By creating an account you agree to our <Link to="/terms">terms and conditions</Link>.</small>
    </AuthCard>
  );
}

export function ForgotPassword() {
  useTitle('Reset your password');
  const navigate = useNavigate();
  const [codeSent, setCodeSent] = useState(false);
  const request = useForm({ email: '' }, async ({ email }) => {
    await account.requestReset(email.trim());
    setCodeSent(true);
  });
  const reset = useForm({ resetOtp: '', password: '' }, async ({ resetOtp, password }) => {
    if (!STRONG_PASSWORD.test(password)) throw new Error(`Choose a stronger password. ${PASSWORD_HELP}.`);
    await account.resetPassword({ email: request.values.email.trim(), resetOtp: resetOtp.trim(), password });
    navigate('/login', { state: { message: 'Your password has been changed. Please sign in.' } });
  });

  if (!codeSent) {
    return (
      <AuthCard
        key="request"
        title="Reset your password"
        intro="Enter your email and we will send you a code."
        form={request}
        button="Send code"
        busyLabel="Sending…"
        footer={<Link to="/login">Back to sign in</Link>}
      >
        <label>Email<input type="email" autoComplete="email" required {...request.field('email')} /></label>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      key="reset"
      title="Enter your code"
      intro={`If ${request.values.email.trim()} has an account, a 6-digit code is on its way to it.`}
      form={reset}
      button="Change password"
      busyLabel="Changing…"
      footer={<button className="link-button" type="button" onClick={() => setCodeSent(false)}>Use a different email or send a new code</button>}
    >
      <label>Code<input inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9 ]{6,8}" title="Enter the 6-digit code" {...reset.field('resetOtp')} /></label>
      <label>New password<input type="password" autoComplete="new-password" required aria-describedby="reset-help" {...reset.field('password')} /></label>
      <small id="reset-help">{PASSWORD_HELP}.</small>
    </AuthCard>
  );
}
