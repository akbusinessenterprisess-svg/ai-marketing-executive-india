# Cloudflare Worker upgrade — AI Website Studio

This folder contains a complete replacement Worker entry point at `cloudflare-worker/worker.js`.

## What it adds

- Preserves the existing default chat request and response format: send `message` and optional `businessProfile`; receive `reply`, `model`, and `status`.
- Adds `mode: "website"` for the AI Website Studio.
- Uses the same Gemini API secret binding, model, backup model, CORS origin, timeout and fallback strategy.
- Website mode returns a validated structured `website` object. The browser preview still escapes text and does not execute AI-generated HTML.
- Contact phone, email and location are taken from the supplied business profile, not invented by the model.

## Deploy carefully

1. Open the Cloudflare dashboard and select the existing `digital-business-ai-brain` Worker.
2. Keep the existing `GEMINI_API_KEY` secret binding. Do not paste the key into source code.\n3. Add a Worker environment variable named `FIREBASE_WEB_API_KEY` using the Web API key from the same Firebase project. This is the project's public Firebase API key, not a service-account credential. The Worker uses Firebase Auth's `accounts:lookup` endpoint to validate the ID token and checks the `super_admin` / `platformOwner` custom claims.\n4. Keep `FIREBASE_WEB_API_KEY` scoped to this Worker environment. Do not add a service-account private key to the Worker.
5. Replace the Worker script with the contents of `cloudflare-worker/worker.js`.
6. Save and deploy only when you are ready to enable website generation.
7. Test the GET health endpoint.
8. Test normal chat with a small message and confirm the response still contains `reply`.
9. Test website mode from the owner-only Studio page. A successful response contains `website` and `mode: "website"`.

## Important

- This file is committed to the feature branch only. It has **not** been deployed to Cloudflare.
- No Firebase settings, database rules, payments, billing, or live customer sites are changed.
- Gemini usage may incur charges depending on the API account and model availability. Check the Google AI billing/quota terms before production use.
- The browser preview is not saved or shared yet. It is a private temporary preview, not a publishable customer demo.
- This Worker does not authenticate the caller as a Firebase owner. The Studio page checks owner claims in the browser, but a determined caller could invoke the Worker endpoint directly. Before commercial launch, add server-side Firebase ID token verification in the Worker and enforce owner claims there.
- The existing site's publishing and subscription controls still need backend enforcement before accepting customer payments.
