import { identity } from './api.js';
import { useLoad } from './useLoad.js';

export const FREQUENCIES = [
  { id: 'MONTHLY', label: 'Every month', unit: 'month' },
  { id: 'WEEKLY', label: 'Every week', unit: 'week' },
  { id: 'DAILY', label: 'Every day', unit: 'month' },
];

// The backend counts weekly plans in weeks and the others in months, but always wants months.
export const planLength = (frequency, duration) => (frequency === 'WEEKLY'
  ? { durationInWeeks: duration, durationInMonths: Math.ceil((duration * 7) / 30) }
  : { durationInMonths: duration });

// What a customer must complete before paying in instalments.
export function useIdentitySteps(userId) {
  return useLoad(`identity-${userId}`, async (options) => {
    const [personal, employment, bank, verified, terms] = await Promise.all([
      identity.personal(options),
      identity.employment(options),
      identity.bank(options),
      identity.verified(userId, options),
      identity.terms(options),
    ]);
    const checks = verified?.verifiedTypes ?? [];
    const steps = [
      { key: 'personal', label: 'Personal details', done: Boolean(personal) },
      { key: 'employment', label: 'Employment', done: Boolean(employment) },
      { key: 'number', label: 'BVN or NIN', done: checks.includes('BVN') || checks.includes('NIN') },
      { key: 'bank', label: 'Bank account', done: Boolean(bank?.accountNumber) },
      { key: 'terms', label: 'Terms', done: terms?.termsAccepted === true },
    ];
    return { personal, employment, bank, steps, ready: steps.every((step) => step.done) };
  });
}
