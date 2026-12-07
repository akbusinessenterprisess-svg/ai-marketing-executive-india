# Super Admin activation (one-time)

The approved platform-owner identity is:

- Email: `akbusinessenterprisess@gmail.com`
- Verified phone: `+919920360237`
- Firebase project: `ai-marketing-executive-india`
- Role: `super_admin`

## Security design

The callable function `bootstrapSuperAdmin` grants the role only when all of these are true:

1. The caller is signed in to Firebase Authentication.
2. The Firebase ID token contains the exact approved email and `email_verified: true`.
3. The ID token contains the exact verified phone number.
4. The caller supplies the one-time bootstrap secret stored in Firebase Functions Secret Manager.
5. The RTDB one-time lock has not been claimed by another UID.
6. Firebase App Check is enforced.

The browser cannot grant its own role. The function uses the Admin SDK to set custom claims. The bootstrap lock is stored server-side.

## Deployment and one-time setup

Run from the repository root in an environment authenticated to the correct Google/Firebase account:

```bash
firebase use ai-marketing-executive-india
firebase functions:secrets:set SUPER_ADMIN_BOOTSTRAP_SECRET
```

When prompted, enter a newly generated random secret of at least 32 characters. Do not commit it, paste it into chat, or put it in website JavaScript.

Then deploy:

```bash
npm --prefix functions install
firebase deploy --only functions:bootstrapSuperAdmin
```

## Owner verification and invocation

1. Sign in using `akbusinessenterprisess@gmail.com`.
2. Complete Firebase email verification.
3. Link and verify `+919920360237` with Firebase Phone Authentication on the same Firebase user. Do not create a second account for the phone.
4. Obtain a fresh ID token after verification (sign out/in or force-refresh it).
5. Call the callable function once from an authenticated, App-Check-enabled client, passing the bootstrap secret securely. Never log or persist the secret in the browser.
6. On success, sign out and sign in again to refresh custom claims. The ID token should contain `role: "super_admin"` and `platformOwner: true`.

## Important current limitation

This repository currently has a static GitHub Pages front end and Firebase client authentication. The callable function is a secure server-side role-granting foundation, but it is **not active until deployed** and the verified identity and one-time secret are supplied. The current app does not yet include the phone-linking UI, protected admin dashboard, or a safe secret-entry bootstrap screen. Do not expose the bootstrap secret in a public webpage or GitHub Pages code.

The approved phone is stored in E.164 form as `+919920360237`. This is the same number as `9920360237` with India's country code.
