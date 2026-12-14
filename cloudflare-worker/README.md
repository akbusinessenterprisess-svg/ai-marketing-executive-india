# Cloudflare Worker upgrade — AI Website Studio

This folder contains the replacement entry point for the existing `digital-business-ai-brain` Worker.

## Capabilities

- Preserves existing chat requests and the `reply`, `model`, and `status` response fields.
- Adds owner-only `mode: "website"` generation with validated structured website JSON.
- Preserves the Gemini primary/backup model fallback.
- Website generation authorization is checked by the Firebase callable function `verifyWebsiteStudioOwner`. Firebase verifies the ID token and the Admin SDK-backed callable checks the Super Admin custom claims.
- Normal chat requests retain their existing authentication behavior.

## Deployment steps

1. Confirm the Firebase project is `ai-marketing-executive-india`. The repository now includes `.firebaserc` to pin this project for Firebase CLI commands.
2. Deploy Firebase Functions and Realtime Database rules from the repository root:
   `firebase deploy --only functions,database`
3. In Cloudflare, open the `digital-business-ai-brain` Worker.
4. Keep the existing `GEMINI_API_KEY` secret binding. Never put the key in source code.
5. Replace the Worker script with `cloudflare-worker/worker.js` and deploy it.
6. Test GET health, existing chat, and owner-only website generation from the Studio page.

## Firebase Functions secrets

Two existing functions require secrets:
- `SUPER_ADMIN_BOOTSTRAP_SECRET` — used only by the one-time Super Admin bootstrap function.
- `DEMO_IDENTITY_PEPPER` — used by the free-demo identity hashing function.

If these secrets are not already configured in this Firebase project, create strong random values and set them with Firebase CLI before deploying Functions. Do not put secret values in GitHub, source files, or chat messages.

## Safety and cost

- No Firebase billing upgrade or Cloudflare deployment is performed by this code change.
- Gemini usage may incur charges depending on the Google AI account, quotas, and model availability.
- The Worker does not save or publish websites. Firebase callable functions handle customer demos, approvals, rental activation, and subscription-protected publishing.
- Deploying Functions and database rules is required before deploying the Worker replacement.
- Test the full customer journey using a non-paying test account before accepting real customer orders.
