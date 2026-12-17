# Digital Business AI Technologies

**Tagline: Your Business. Powered by AI.**

A mobile-first prototype for **One AI Business Executive** with four integrated capabilities: Sales, Marketing, Customer Care and Business Management. Management is built into the same employee; there is no separate AI Manager subscription.

## Current features

- Firebase Email/Password and Google sign-in.
- Create a business workspace; the account that creates it is its owner.
- List the signed-in user's workspaces.
- Add, search and remove leads stored in the selected Firebase business workspace.
- Store contact permission status with each workspace lead.
- Generate English, Hindi and Marathi outreach drafts.
- Interactive simulated product preview at [ai-employee-demo.html](ai-employee-demo.html); clearly labelled as a simulation, not a live AI connection.
- Save campaign drafts in the selected Firebase business workspace and suggest a basic customer reply.

## Current limitations

Firebase account access and workspace creation are connected. Leads and campaign drafts sync under the selected business workspace in Firebase Realtime Database. The workspace selector is available after sign-in. AI generation is currently template-based. The interactive AI Business Executive demo uses sample browser-side responses and is not connected to a live AI model or external channels. There is no automated lead discovery or email/SMS/WhatsApp sending.

## Firebase setup

Follow [FIREBASE_SETUP.md](FIREBASE_SETUP.md). Publish the latest tenant-scoped rules from `database.rules.json` in Firebase Console → Realtime Database → Rules before creating or using workspaces. The app cannot publish these rules automatically. Add the actual website host to Firebase Authentication's authorized domains before testing sign-in.

## Demo protection

See [AUTOMATIC_DEMO_PROTECTION.md](AUTOMATIC_DEMO_PROTECTION.md) for the 48-hour automatic demo backend, duplicate-identity protection, deployment steps and remaining launch requirements. The callable is code-complete but is not live until Firebase Functions, App Check, phone verification and the customer setup UI are configured.

## Product model

The customer-facing product is one AI Business Executive handling Sales, Marketing, Customer Care and Business Management. The employee uses one shared business knowledge base, routes tasks internally, prepares reports and requests owner approval for sensitive actions.

## Next development

1. Test Firebase rules and cross-device workspace data access.
2. Add secure team invitations and role management.
3. Add secure server-side AI integration.
4. Add compliant lead discovery/import from permitted sources.
5. Add approved email and WhatsApp integrations with opt-in, opt-out and audit controls.
6. Add reports, subscriptions and platform-owner administration.

Use only lawful, permitted contact sources. A publicly visible phone number or email address is not automatic marketing consent. Respect opt-outs and applicable Indian privacy, TRAI/DLT and channel-provider requirements.

## Run

Serve the static files from an HTTPS website. Firebase Auth popup sign-in may not work from a local `file://` URL.

## WhatsApp platform development (in progress)

- Product architecture and release gates: `docs/WHATSAPP_PLATFORM_ARCHITECTURE.md`.
- Indian language coverage registry: `config/indian-languages.json` (English plus the 22 scheduled Indian languages; translations and native-speaker QA are still pending).
- Workspace interface preview: `platform/index.html` (no live WhatsApp sending yet).
- Open the preview from the main dashboard using **WhatsApp Platform**.

The platform preview is a UI shell only. Live WhatsApp requires approved Meta/BSP onboarding, server-side token storage, webhook verification, consent controls, provider billing confirmation and usage reconciliation. Do not enter customer or provider secrets into the static website.


## Website Builder module

A separate customer mini-website editor is available at `website-builder/`. It supports customer sign-in, one website draft per account, business profile and service editing, logo/cover image uploads, public website rendering and subscription-gated publishing. See `website-builder/README.md` and `website-builder/ADMIN_SETUP.md` for Firebase rules, storage setup and admin deployment requirements. The ₹499 monthly starter plan is a proposed price; manual payment confirmation and secure admin activation are required before publishing.


## AI Call Assistant Platform (MVP in progress)

- Open the multi-client dashboard at `voice-platform/`.
- Each existing business workspace can store a separate AI receptionist profile.
- The dashboard includes a local sample conversation preview.
- This is not yet connected to live telephone calls. Provider selection, secure call webhooks, call records, appointments and billing remain launch stages.
- Architecture and safety requirements: `docs/VOICE_CALL_PLATFORM_ARCHITECTURE.md`.
