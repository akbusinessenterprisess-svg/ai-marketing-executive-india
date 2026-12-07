# Automatic 48-hour demo protection

## Intended customer flow
1. A customer creates an account and verifies the email and mobile number.
2. The signed-in customer submits business name, category, city and (optionally) website.
3. The callable `createAutomaticDemo` creates a workspace and starts a 48-hour demo immediately. There is no manual approval.
4. The demo record includes provisional usage caps: 50 AI interactions, 20 prospect records, 5 marketing drafts and 10 customer-care simulations.
5. At expiry, the application must check the server-stored `expiresAt` before allowing every paid-feature operation. A browser countdown alone is not enforcement.
6. A paid subscription must replace the demo entitlement after payment is verified server-side.

## Duplicate-demo protection
The callable requires Firebase Authentication, a verified email, a verified phone number and Firebase App Check. It reserves HMAC-hashed email, phone and business identity keys in one Realtime Database transaction. A repeat on any of those identifiers is rejected. If a website is supplied, its normalized domain is the business identity; otherwise the normalized business name, category and city are used.

This is a meaningful abuse barrier, not a guarantee of one demo per human. A person can still change business details, use another device, phone or email, or register a different business identity. Device/IP signals should be used only as risk/rate-limit signals, not as proof of identity. Do not promise perfect fraud prevention.

## Required deployment setup
The callable is implemented in `functions/index.js`, but is not active until deployed.

1. Upgrade the Firebase project to the plan required for Cloud Functions (typically Blaze; check current Firebase billing requirements).
2. Set a long random secret in Secret Manager:
   `firebase functions:secrets:set DEMO_IDENTITY_PEPPER`
   Use a secret manager prompt; never commit or share the value.
3. Install function dependencies:
   `npm --prefix functions install`
4. Deploy:
   `firebase deploy --only functions:createAutomaticDemo`
5. Publish `database.rules.json` to Realtime Database Rules.
6. Enable and initialize Firebase App Check for the production web app before calling the function.
7. Connect the registration/business setup UI to the callable. It must require verified email and verified phone before invoking it.
8. Enforce demo expiry and usage caps in every backend feature endpoint. The current static UI and existing template-based dashboard do not yet enforce these caps.

## Important current limitations
- The public homepage enquiry form is not the registration/demo provisioning UI and does not invoke this function.
- Phone verification/linking UI is not yet implemented.
- App Check initialization is not yet present in the web client.
- There is no payment gateway or paid-subscription activation flow yet.
- A demo expiry timestamp does not automatically lock all app features until those features check it server-side.
- The claim registry is a single RTDB transaction suitable for an early low-volume pilot; for high scale, move identity reservations to a transactional database/Cloud SQL or another store with unique constraints.
