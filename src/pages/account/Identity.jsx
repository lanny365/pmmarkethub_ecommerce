import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loading, Problem } from '../../components/ui.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { identity, places } from '../../lib/api.js';
import { useIdentitySteps } from '../../lib/instalments.js';
import { useForm } from '../../lib/useForm.js';
import { useLoad, useTitle } from '../../lib/useLoad.js';

const MAX_FILE_BYTES = 9 * 1024 * 1024;
const MONEY_RANGES = ['N11,000 - N40,000', 'N41,000 - N100,000', 'N101,000 - N200,000', 'N200,000+'];
const SECTORS = ['Educational Sector', 'Healthcare', 'Technology', 'Finance', 'Manufacturing', 'Government', 'Other'];

// Values are the backend's own names.
const GENDERS = { MALE: 'Male', FEMALE: 'Female' };
const MARITAL = { SINGLE: 'Single', MARRIED: 'Married', DIVORCED: 'Divorced', WIDOWED: 'Widowed' };
const BILLS = { NEPA: 'Electricity bill', WATER: 'Water bill', LAWMA: 'LAWMA bill', BANK_STATEMENT: 'Bank statement' };
const WORK = { EMPLOYED: 'Employed', SELF_EMPLOYED: 'Self-employed', UNEMPLOYED: 'Not working' };
const ROLES = {
  BANKER: 'Banker', ENGINEER: 'Engineer', FARMER: 'Farmer', ACCOUNTANT: 'Accountant', MANAGER: 'Manager', DOCTOR: 'Doctor', CONTRACTOR: 'Contractor',
};
const NOT_WORKING = { RECENTLY_GRADUATED: 'Recently graduated', RESIGNED: 'Resigned', DISMISSED: 'Lost my job', RETIRED: 'Retired' };
const PAY_FROM = {
  SAVINGS: 'Savings', FAMILY_AND_FRIENDS: 'Family and friends', PENSION_FUND: 'Pension', INVESTMENT: 'Investments', GIFT: 'Gifts', INSURANCE: 'Insurance',
};

const same = (values) => Object.fromEntries(values.map((value) => [value, value]));

function Choice({ label, options, required = true, ...field }) {
  return (
    <label>
      {label}
      <select required={required} {...field}>
        <option value="">Choose</option>
        {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );
}

function SaveButton({ form, children = 'Save' }) {
  return (
    <>
      {form.error && <p className="form-error" role="alert">{form.error}</p>}
      <button className="button-primary" type="submit" disabled={form.busy}>{form.busy ? 'Saving…' : children}</button>
    </>
  );
}

export function Identity() {
  useTitle('Identity checks');
  const { user, notify } = useStore();
  const status = useIdentitySteps(user.id);
  const [open, setOpen] = useState(null);

  if (status.loading) return <Loading label="Loading your identity checks…" />;
  if (status.error) return <Problem error={status.error} onRetry={status.reload} />;

  const { steps, ready, personal, employment, bank } = status.data;
  const current = open ?? steps.find((step) => !step.done)?.key;
  const saved = () => {
    setOpen(null);
    status.reload();
    notify('Saved.');
  };
  const forms = {
    personal: <Personal details={personal} onSaved={saved} />,
    employment: <Employment details={employment} onSaved={saved} />,
    number: <BvnOrNin personal={personal} onSaved={saved} />,
    bank: <Bank details={bank} onSaved={saved} />,
    terms: <AcceptTerms onSaved={saved} />,
  };

  return (
    <section className="panel">
      <h1>Identity checks</h1>
      <p>{ready ? 'All done. You can pay in instalments at checkout.' : 'You only need these to pay in instalments. Paying in full needs none of them.'}</p>
      <ol className="steps">
        {steps.map((step) => {
          // A confirmed number and accepted terms cannot be changed afterwards.
          const locked = step.done && (step.key === 'number' || step.key === 'terms');
          const expanded = current === step.key && !locked;
          return (
            <li key={step.key} className={step.done ? 'done' : ''}>
              <div className="panel-head">
                <strong>{step.label}</strong>
                <span>{step.done ? 'Done' : 'To do'}</span>
                {!locked && !expanded && <button className="link-button" type="button" aria-label={`${step.done ? 'Edit' : 'Start'} ${step.label}`} onClick={() => setOpen(step.key)}>{step.done ? 'Edit' : 'Start'}</button>}
              </div>
              {expanded && forms[step.key]}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Personal({ details, onSaved }) {
  const { user } = useStore();
  const [file, setFile] = useState(null);
  const form = useForm(
    {
      firstName: details?.firstName || user.firstName,
      lastName: details?.lastName || user.lastName,
      phoneNumber: details?.phoneNumber || user.phoneNumber,
      dateOfBirth: /^\d{4}-\d{2}-\d{2}$/.test(details?.dateOfBirth) ? details.dateOfBirth : '',
      gender: details?.gender || '',
      maritalStatus: details?.maritalStatus || '',
      homeAddress: details?.homeAddress || '',
      stateId: '',
      lgaId: '',
      utilityBillType: '',
    },
    async (values) => {
      if (file && file.size > MAX_FILE_BYTES) throw new Error('That file is too large. Choose one smaller than 9 MB.');
      const body = new FormData();
      body.append('userId', user.id);
      body.append('email', user.email);
      Object.entries(values).forEach(([name, value]) => value && body.append(name, value.trim()));
      if (file) body.append('utilityBillPicture', file);
      await identity.savePersonal(body);
      onSaved();
    },
  );
  const { stateId } = form.values;
  const states = useLoad('states', places.states);
  const lgas = useLoad(`lgas-${stateId}`, (options) => (stateId ? places.lgas(stateId, options) : Promise.resolve([])));
  const adultBefore = new Date();
  adultBefore.setFullYear(adultBefore.getFullYear() - 18);

  return (
    <form className="form" onSubmit={form.onSubmit}>
      <div className="form-pair">
        <label>First name<input required maxLength={60} {...form.field('firstName')} /></label>
        <label>Last name<input required maxLength={60} {...form.field('lastName')} /></label>
        <label>Phone number<input type="tel" required pattern="[+0-9][0-9 \-]{9,16}" title="Enter a valid phone number" {...form.field('phoneNumber')} /></label>
        <label>Date of birth<input type="date" required max={adultBefore.toISOString().slice(0, 10)} {...form.field('dateOfBirth')} /></label>
        <Choice label="Gender" options={GENDERS} {...form.field('gender')} />
        <Choice label="Marital status" options={MARITAL} {...form.field('maritalStatus')} />
        <label>
          State
          <select required value={stateId} onChange={(event) => form.setValues((values) => ({ ...values, stateId: event.target.value, lgaId: '' }))}>
            <option value="">{states.loading ? 'Loading…' : 'Choose'}</option>
            {(states.data ?? []).map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
          </select>
        </label>
        <label>
          Local government area
          <select required disabled={!stateId || !lgas.data} {...form.field('lgaId')}>
            <option value="">{stateId && lgas.loading ? 'Loading…' : 'Choose'}</option>
            {(lgas.data ?? []).map((lga) => <option key={lga.id} value={lga.id}>{lga.name}</option>)}
          </select>
        </label>
      </div>
      {(states.error || lgas.error) && <Problem error={states.error || lgas.error} onRetry={states.error ? states.reload : lgas.reload} />}
      <label>Home address<input required minLength={5} maxLength={250} {...form.field('homeAddress')} /></label>
      <div className="form-pair">
        <Choice label="Proof of address" required={!details || Boolean(file)} options={BILLS} {...form.field('utilityBillType')} />
        <label>Photo or PDF of it<input type="file" required={!details} accept=".jpg,.jpeg,.png,.pdf" onChange={(event) => setFile(event.target.files[0] ?? null)} /></label>
      </div>
      {details && <small>Leave the proof of address empty to keep the one you sent before.</small>}
      <SaveButton form={form} />
    </form>
  );
}

const WORK_FIELDS = {
  EMPLOYED: ['nameOfCompany', 'sector', 'jobRole', 'employerName', 'employerEmail', 'employerPhoneNumber', 'yearsOfEmployment', 'salaryRange'],
  SELF_EMPLOYED: ['sector', 'descriptionOfServiceProduct', 'cacRegistrationNumber', 'employerOfLabour', 'profitRange'],
  UNEMPLOYED: ['reasonForUnemployment', 'intentionForPayment', 'savingsRange'],
};

function Employment({ details, onSaved }) {
  const { user } = useStore();
  const names = [...new Set(Object.values(WORK_FIELDS).flat())];
  const form = useForm(
    { employmentType: details?.employmentType || '', ...Object.fromEntries(names.map((name) => [name, String(details?.[name] ?? '')])) },
    async (values) => {
      const body = { userId: user.id, employmentType: values.employmentType };
      // Only what applies to this kind of work; the rest is cleared.
      WORK_FIELDS[values.employmentType].forEach((name) => {
        if (values[name] !== '') body[name] = values[name].trim();
      });
      if (body.yearsOfEmployment) body.yearsOfEmployment = Number(body.yearsOfEmployment);
      if (body.employerOfLabour) body.employerOfLabour = body.employerOfLabour === 'true';
      await identity.saveEmployment(body);
      onSaved();
    },
  );
  const { employmentType } = form.values;

  return (
    <form className="form" onSubmit={form.onSubmit}>
      <Choice label="Work status" options={WORK} {...form.field('employmentType')} />
      <div className="form-pair">
        {employmentType === 'EMPLOYED' && (
          <>
            <label>Company name<input required maxLength={120} {...form.field('nameOfCompany')} /></label>
            <Choice label="Sector" options={same(SECTORS)} {...form.field('sector')} />
            <Choice label="Job role (if listed)" required={false} options={ROLES} {...form.field('jobRole')} />
            <label>Employer’s name<input required maxLength={120} {...form.field('employerName')} /></label>
            <label>Employer’s email<input type="email" required maxLength={120} {...form.field('employerEmail')} /></label>
            <label>Employer’s phone<input type="tel" required pattern="[+0-9][0-9 \-]{9,16}" title="Enter a valid phone number" {...form.field('employerPhoneNumber')} /></label>
            <label>Years in this job<input type="number" required min="0" max="60" {...form.field('yearsOfEmployment')} /></label>
            <Choice label="Monthly salary" options={same(MONEY_RANGES)} {...form.field('salaryRange')} />
          </>
        )}
        {employmentType === 'SELF_EMPLOYED' && (
          <>
            <label>Type of business<input required maxLength={120} placeholder="For example, tailoring" {...form.field('sector')} /></label>
            <label>What you sell or do<input required maxLength={250} {...form.field('descriptionOfServiceProduct')} /></label>
            <label>CAC number (optional)<input maxLength={40} {...form.field('cacRegistrationNumber')} /></label>
            <Choice label="Do you employ other people?" options={{ true: 'Yes', false: 'No' }} {...form.field('employerOfLabour')} />
            <Choice label="Monthly profit" options={same(MONEY_RANGES)} {...form.field('profitRange')} />
          </>
        )}
        {employmentType === 'UNEMPLOYED' && (
          <>
            <Choice label="Reason" options={NOT_WORKING} {...form.field('reasonForUnemployment')} />
            <Choice label="How you will pay" options={PAY_FROM} {...form.field('intentionForPayment')} />
            <Choice label="Your savings" options={same(MONEY_RANGES)} {...form.field('savingsRange')} />
          </>
        )}
      </div>
      <SaveButton form={form} />
    </form>
  );
}

function BvnOrNin({ personal, onSaved }) {
  const { user } = useStore();
  const form = useForm({ kind: 'bvn', number: '' }, async ({ kind, number }) => {
    const person = {
      userId: user.id,
      firstName: personal.firstName,
      lastName: personal.lastName,
      dateOfBirth: personal.dateOfBirth,
    };
    if (kind === 'bvn') await identity.checkBvn({ ...person, bvn: number, phoneNumber: personal.phoneNumber });
    else await identity.checkNin({ ...person, nin: number });
    onSaved();
  });

  if (!personal) return <p>Save your personal details first. We check your number against them.</p>;
  return (
    <form className="form" onSubmit={form.onSubmit}>
      <Choice label="Which number?" options={{ bvn: 'BVN', nin: 'NIN' }} {...form.field('kind')} />
      <label>11-digit number<input required inputMode="numeric" autoComplete="off" pattern="[0-9]{11}" maxLength={11} title="Enter all 11 digits" {...form.field('number')} /></label>
      <small>The name on it must match the name in your personal details.</small>
      <SaveButton form={form}>Check my number</SaveButton>
    </form>
  );
}

function Bank({ details, onSaved }) {
  const { user } = useStore();
  const form = useForm(
    { bankName: details?.bankName || '', accountNumber: details?.accountNumber || '', accountName: details?.accountName || '' },
    async (values) => {
      // The save replaces the whole record, so numbers already on it are sent back with it.
      await identity.saveBank({ userId: user.id, bvn: details?.bvn ?? null, nin: details?.nin ?? null, ...values });
      onSaved();
    },
  );
  return (
    <form className="form" onSubmit={form.onSubmit}>
      <label>Bank<input required maxLength={80} {...form.field('bankName')} /></label>
      <label>Account number<input required inputMode="numeric" autoComplete="off" pattern="[0-9]{10}" maxLength={10} title="Enter all 10 digits" {...form.field('accountNumber')} /></label>
      <label>Account name<input required maxLength={120} {...form.field('accountName')} /></label>
      <SaveButton form={form} />
    </form>
  );
}

function AcceptTerms({ onSaved }) {
  const { user } = useStore();
  const form = useForm({}, async () => {
    await identity.acceptTerms(user.id);
    onSaved();
  });
  return (
    <form className="form" onSubmit={form.onSubmit}>
      <label className="check"><input type="checkbox" required /><span>I have read and accept the <Link to="/terms" target="_blank">terms and conditions</Link>.</span></label>
      <SaveButton form={form}>Accept</SaveButton>
    </form>
  );
}
