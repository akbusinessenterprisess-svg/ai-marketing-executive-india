# AI Marketing Executive India

Mobile-first prototype for a business marketing and customer-support workspace.

## Current features

- Firebase Email/Password and Google sign-in.
- Create a business workspace; the account that creates it is its owner.
- List the signed-in user's workspaces.
- Add, search and remove local sample leads.
- Store contact permission status for each local lead.
- Generate English, Hindi and Marathi outreach drafts.
- Save drafts locally and suggest a basic customer reply.

## Current limitations

Firebase account access and workspace creation are connected. Leads and campaign drafts still stay in the current browser's local storage; they are not yet synced to the workspace. AI generation is currently template-based. There is no automated lead discovery or email/SMS/WhatsApp sending.

## Firebase setup

Follow [FIREBASE_SETUP.md](FIREBASE_SETUP.md). Publish the tenant-scoped rules from `database.rules.json` in Firebase Console → Realtime Database → Rules before creating a workspace. Add the actual website host to Firebase Authentication's authorized domains before testing sign-in.

## Next development

1. Persist leads and campaigns under each business workspace.
2. Add workspace switching and secure team invitations/roles.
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
