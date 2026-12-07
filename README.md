# AI Marketing Executive India

Mobile-first front-end prototype for a business marketing and customer-support workspace.

## Version 0.1 features
- Add, search and remove business leads
- Store a contact permission status for each lead
- Generate English, Hindi and Marathi outreach drafts
- Save draft messages locally
- Generate a basic suggested customer reply

## Important limitations
This is currently a browser-only prototype. It does not yet connect to Firebase, AI APIs, automated lead discovery, email, SMS or WhatsApp. Data is saved only in the current browser's local storage and is not synchronized between devices. No message is sent.

## Planned development
1. Firebase Authentication and tenant-isolated Realtime Database rules.
2. Business profiles and knowledge bases.
3. Secure server-side AI endpoint; never expose API keys in browser code.
4. Permission-aware lead discovery/import from permitted sources.
5. Official email and WhatsApp integrations with opt-in, opt-out and audit controls.
6. Reports, subscriptions and platform-owner administration.

Use only lawful, permitted contact sources. Do not send unsolicited marketing. Respect opt-outs and applicable Indian privacy, TRAI/DLT and channel-provider requirements.

## Run
Open `index.html` in a browser or deploy as a static website. No build step is required.