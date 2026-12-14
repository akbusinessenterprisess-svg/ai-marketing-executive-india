# AI Website Studio — implementation notes

The owner-only AI Studio is at `website-builder/ai-studio.html`. It requires Firebase custom claims:
- `role: "super_admin"`
- `platformOwner: true`

## Customer workflow

1. Owner enters business details and generates a website draft.
2. Owner reviews the sandboxed preview and creates a private customer demo link.
3. The demo link expires after 14 days. The customer can approve it or request changes.
4. Owner reviews the customer's response in AI Studio.
5. Customer creates a Website Builder account and verifies the account email.
6. After confirming payment, the owner enters the customer's account email and chooses:
   - ₹499 for 30 days
   - ₹2,999 for 365 days
7. The backend assigns the approved website to that customer and activates the rental.
8. Customer signs in, edits the website if needed, saves the draft, and publishes.
9. Public website requests check the subscription expiry. Expired sites are not served.

## Backend and security

- Cloudflare Worker website mode verifies Firebase ID tokens and platform-owner custom claims. Configure `FIREBASE_WEB_API_KEY` in Cloudflare before deploying the replacement Worker.
- Firebase callable functions create and retrieve demo links, record customer approval/change requests, convert approved demos after manual payment confirmation, save customer drafts, and publish websites.
- Realtime Database rules block direct browser writes to website records and customer indexes.
- Public websites are delivered through the `getPublishedWebsite` callable, which checks publication status and rental expiry on every request.
- Customer email/password registration sends a verification email. The owner activation function requires a verified customer email.
- No payment gateway or recurring billing is configured. Payment confirmation is manual.

## Remaining limitations

- No custom domains or customer-specific branded domains.
- No automatic payment collection or recurring billing.
- No production deployment has been performed. Firebase Functions, Realtime Database rules, and the Cloudflare Worker replacement are code changes on the feature branch only.
- Live end-to-end testing still needs to be completed after deployment.

## Deployment order

1. Review and merge the GitHub pull request.
2. Deploy Firebase Functions and Realtime Database rules together.
3. Configure the Cloudflare Worker `FIREBASE_WEB_API_KEY` variable, retain `GEMINI_API_KEY`, then deploy the Worker replacement.
4. Test owner login, AI generation, customer demo approval, manual payment activation, customer publishing, and expired-site blocking before taking orders.
