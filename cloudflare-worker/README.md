# Cloudflare Worker upgrade — AI Website Studio

This folder contains a replacement entry point for the existing `digital-business-ai-brain` Worker.

## What it supports

- Preserves existing chat requests and the `reply`, `model`, `status` response.
- Adds `mode: "website"` and validated structured website JSON.
- Preserves the Gemini primary/backup model fallback.
- Website-generation requests validate the Firebase ID token through Firebase Auth and require both custom claims: `role: "super_admin"` and `platformOwner: true`.
- Normal chat requests keep their previous authentication behavior.

## Deployment steps

1. Open the Cloudflare dashboard and select `digital-business-ai-brain`.
2. Keep the existing `GEMINI_API_KEY` secret binding. Never paste the key into source code.
3. Add a Worker environment variable named `FIREBASE_WEB_API_KEY` using the Web API key from the same Firebase project. This is the public Firebase Web API key, not a service-account credential.
4. Ensure the Firebase API key permits Identity Toolkit requests from the Worker. Do not add a service-account private key to Cloudflare.
5. Replace the Worker script with `cloudflare-worker/worker.js`.
6. Save and deploy only when ready.
7. Test GET health, normal chat, and website generation from the owner-only Studio page.

## Important

- This replacement is committed to the feature branch only. It has **not** been deployed to Cloudflare.
- The existing production Worker remains unchanged.
- Gemini usage may incur charges depending on the Google AI account, quotas, and model availability. No billing upgrade has been made.
- The Worker does not save or publish websites. Firebase callable functions handle client demos, approval, draft assignment, rental activation, and publishing.
- The Firebase functions and database rules must also be deployed before the complete workflow can be tested.
