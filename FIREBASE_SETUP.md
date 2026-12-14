# Firebase setup

Firebase project: `ai-marketing-executive-india`

The browser app now initializes Firebase Authentication and Realtime Database from `firebase.js`. Email/password and Google sign-in are wired in `auth.js`. No Analytics SDK is loaded.

## One-time console steps

1. In Firebase Console, open **Realtime Database → Rules**.
2. Replace the rules with the exact contents of this repository's `database.rules.json`.
3. Click **Publish**. The rules keep data private and allow a signed-in user to create a business, establish their own owner membership, and access only that business workspace.
4. In **Authentication → Settings → Authorized domains**, ensure the domain serving the website is listed. For GitHub Pages this is normally `akbusinessenterprisess-svg.github.io`; add it only if that is the actual hosting domain. Google sign-in also requires the provider's support email to be configured.
5. Deploy the site over HTTPS before testing sign-in. Opening the HTML as a local file may not work with Firebase Auth or Google popup sign-in.

## Current connected features

- Email/password account creation and sign-in.
- Google popup sign-in.
- Sign-out.
- Create a business workspace with the signed-in user as owner.
- List the signed-in user's workspaces.

## Security scope and current limitations

- The Realtime Database rules are tenant-scoped. Workspace records are readable by active members; only owner/manager roles can write workspace data. At this stage, the UI creates owner memberships only; team invitations and role management are not implemented.
- The user-owned workspace index can only be read/written by that signed-in user. A forged index entry does not grant access to another business; the business and workspace rules still check membership.
- Leads and campaign drafts in the current prototype still use browser localStorage; they are not yet synchronized to the business workspace.
- This is an early MVP foundation, not a production security audit. Add emulator tests for cross-tenant access, owner changes, membership lifecycle and validation before onboarding real customer data.
- Do not put Gemini, email, WhatsApp, payment, or service-account private keys in browser JavaScript. Outbound messaging and privileged operations need trusted server-side code and policy checks.
- Do not send marketing to contacts with unknown permission. Keep opt-out and suppression controls.

## Firebase web configuration

The Firebase web configuration is in `firebase.js`. Firebase web API keys identify the project and are not service-account secrets. Restrict the key to the required APIs and actual website referrers in Google Cloud once the final hosting domain is known. Never publish service-account JSON or private server credentials.


## Website Builder Firebase setup

The Website Builder module also uses the same Realtime Database and Firebase Storage project. Publish the latest root `database.rules.json` to Realtime Database → Rules. Its `websiteSites` branch allows public reads only after publication and owner reads/writes for drafts; subscription status is owner-readable and cannot be changed by browser clients.

Storage rules are in `website-builder/storage.rules`. The root `firebase.json` now references this rules file. Confirm Storage is enabled and publish the rules before testing image uploads. The module accepts public website images only (JPG/PNG/WebP, under 5 MB per file). Do not upload private documents.

The protected subscription admin callables are in `functions/index.js`. They require the existing Super Admin bootstrap, App Check, deployed Functions and an active Firebase billing configuration. They have not been deployed by a GitHub Pages push. Follow `website-builder/ADMIN_SETUP.md` before using the admin screen.
