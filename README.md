# KT Bites: ordering app

React + Vite + Firebase. Runs on Firebase's free (Spark) plan.

## Go live

1. `bun install`, then `bun run lint && bun test && bun run build`.
2. Firebase console > Authentication > Sign-in method: enable **Anonymous** (customers) and **Google** (staff). Ordering fails without Anonymous.
3. `npx firebase-tools login`, then `npx firebase-tools deploy`.
4. Authentication > Settings > Authorized domains: check your live domain is listed.
5. Open `https://your-site/#admin`, sign in as the owner and press **Publish menu**.
6. In Settings, enter the real phone, address, Google review link and delivery rules.
7. Staff: add a Firestore document `admins/<their user ID>` (the ID is under Authentication > Users).

## Recommended: block bots

Register the web app in **App Check** with reCAPTCHA v3, put the site key in
`recaptchaSiteKey` in `firebase-applet-config.json`, redeploy, then turn on enforcement.

## What the database rules enforce

- Item names, prices, availability, totals, delivery fee, minimum order and shop-open status.
- Customers read only their own orders. Only admins list, update or delete orders.
- One order per account per minute, and one review per account.

## Limits to know

- Phone numbers are not verified. Call to confirm unusual orders.
- Anonymous accounts are easy to recreate, so turn on App Check.
- Up to 12 different items per order, 20 of each.
- Reward streaks are counted on the customer's device; staff confirm before giving a reward.
