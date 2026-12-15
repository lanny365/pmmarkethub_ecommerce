# PM Market Hub store

The customer website at https://pmmarkethub.com. Built with React and Vite.

## Run it

```bash
npm install
npm run dev
```

`npm run build` creates the live version in `dist`.

## Settings

Settings are in `.env`. They are built into the public website, so never put a password, token or secret key there.

| Name | Meaning |
| --- | --- |
| `VITE_API_BASE_URL` | Address of the backend. |
| `VITE_ANDROID_APP_URL` | Link to the app's APK file or Play Store page. While empty, the site does not mention the app. |

In development, calls to `/api` go through the Vite proxy to `VITE_API_BASE_URL`, which is the live backend: orders placed locally are real.

## Where things are

- `src/lib/api.js`: every call to the backend
- `src/context/StoreContext.jsx`: sign-in, cart, saved items and the unread notification count
- `src/lib/payment.js`: card, bank transfer, USSD and wallet payments
- `src/lib/instalments.js`: plan lengths and the identity checks needed for instalments
- `src/pages`: one file per page; `src/pages/account` holds the account pages (profile, wallet, instalment plans, identity checks, addresses, notifications, support chat)
- `vercel.json`: page routing and security headers on Vercel

Card, bank transfer and USSD payments, and adding money to the wallet, happen on Paystack's own page. The site never asks for card details, so the app's "saved payment card" step is not part of the website's identity checks.

Instalments need personal details (with a proof of address), employment, a BVN or NIN check, a bank account and accepted terms. The website checks these before offering a plan; the backend does not check them itself.
