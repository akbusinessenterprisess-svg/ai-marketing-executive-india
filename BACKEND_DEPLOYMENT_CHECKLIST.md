# Deployment checklist

The GitHub Pages front end deploys automatically from `main`. The two backend deployment workflows are manual because they require account credentials and production secrets.

## Cloudflare Worker

Workflow: **Deploy Digital Business AI Brain**

Add these GitHub Actions repository secrets:

- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with permission to edit Workers.
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID that owns the Worker.
- `GEMINI_API_KEY` — Google AI Studio Gemini API key.

Run the workflow from GitHub → Actions. It uploads the Gemini key as a Cloudflare Worker secret and deploys `cloudflare-worker/worker.js` as `digital-business-ai-brain`.

After deployment, open the Worker URL. Its JSON health response should show `workerOnline: true` and `aiConfigured: true`. This checks secret presence, not a live Gemini inference call. Generate a website draft in the owner Studio to test actual AI access.

## Firebase backend

Workflow: **Deploy Firebase Website Builder Backend**

Add the GitHub Actions secret `FIREBASE_SERVICE_ACCOUNT_AI_MARKETING_EXECUTIVE_INDIA` containing a Google service-account JSON authorized to deploy to Firebase project `ai-marketing-executive-india`.

Before running it, create these Firebase Functions secrets in Firebase Secret Manager:

- `SUPER_ADMIN_BOOTSTRAP_SECRET` — a new random secret of at least 32 characters.
- `DEMO_IDENTITY_PEPPER` — a separate long random secret used to hash demo identities.

Do not commit either secret or paste it into chat. The workflow checks that both exist, then deploys Functions, Realtime Database rules and Storage rules. Firebase Functions deployment requires an eligible billing plan and the service account must have the required Firebase, Cloud Functions, Cloud Build and Secret Manager permissions.

## One-time owner activation and launch checks

Deployment does not automatically grant Super Admin access. Complete the one-time owner activation in `SUPER_ADMIN_ACTIVATION.md`, including verified email and phone on the same Firebase account, App Check, and the bootstrap callable.

Then test:
1. Owner sign-in and AI website generation.
2. Private customer demo creation, customer approval and change requests.
3. Manual payment confirmation and customer account activation.
4. Customer editing, image upload and publishing.
5. Public website access before and after subscription expiry.

Do not accept customer payments or promise production service until these checks pass.
