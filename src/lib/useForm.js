import { useState } from 'react';

// Form values, the busy state and the error shown when `submit` fails.
export function useForm(initial, submit) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return {
    values,
    error,
    busy,
    setValues,
    field: (name) => ({
      name,
      value: values[name],
      onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
    }),
    onSubmit: async (event) => {
      event.preventDefault();
      if (busy) return;
      setError('');
      setBusy(true);
      try {
        await submit(values);
      } catch (problem) {
        setError(problem.message);
      } finally {
        setBusy(false);
      }
    },
  };
}
