# Firebase foundation (safe initial setup)

This project is currently a browser-only prototype. Firebase is **not connected yet**.

## Intended first Firebase services

- Firebase Authentication: email/password and Google sign-in.
- Realtime Database: tenant/workspace data (the project owner prefers RTDB).
- Firebase Hosting: serve the web app.

## Important security rule

The included `database.rules.json` deliberately denies every read and write. This is a safe starting point, not the final application rules. Do not loosen it to `.read: true`, `.write: true`, or merely `auth != null`.

Before enabling customer data, implement and test:
1. Authenticated user identity.
2. A membership record for each user under each business/workspace.
3. Server-verified role checks for workspace owners, staff, and platform administrators.
4. Tenant-scoped paths so one business cannot read another business's leads, messages, campaigns, or knowledge.
5. Server-side validation for sensitive changes, billing, campaign sending, and platform-admin actions.
6. Consent evidence, do-not-contact suppression, audit logs, retention, and deletion workflows.

## Setup sequence

1. Create a separate Firebase project for this app (keep it separate from other websites/apps).
2. Create a Realtime Database in a nearby supported region and keep the rules closed.
3. Enable Email/Password and Google providers in Authentication when ready.
4. Add the Firebase web app and save its public configuration for the frontend. Firebase web config is not a secret; security must come from Authentication, database rules, and server-side authorization.
5. Do not put Gemini, email, WhatsApp, payment, or other private API keys in browser JavaScript.
6. Deploy only after the hosting configuration and reviewed security rules are ready.

## Current limits

The prototype still stores its sample data in the current browser only. It has no real login, cloud sync, AI service, lead scraping, email/SMS/WhatsApp sending, or scheduled automation. Free-tier quotas and provider policies apply; some backend and messaging features may require billing or paid approval.
