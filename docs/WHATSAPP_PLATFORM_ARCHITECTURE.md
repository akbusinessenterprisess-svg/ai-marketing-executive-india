# WhatsApp Marketing & AI Customer Service Platform

## Product decision
Build one multi-tenant SaaS platform for businesses across India. Each business has its own workspace, WhatsApp Business Account/phone number connection, contacts, consent records, templates, conversations, campaigns, usage ledger, invoices and AI knowledge base.

The platform operator intends to collect one consolidated subscription + usage bill from each customer and pay channel/provider costs centrally. This is a commercial requirement, not an assumption that ordinary Cloud API access automatically enables consolidated Meta billing.

## Important provider/billing gate
Before enabling customer onboarding or live sending, confirm the exact Meta/BSP commercial arrangement in writing. Meta's Embedded Signup supports onboarding; direct provider billing and credit-line arrangements depend on Meta partner status and the selected Business Solution Provider agreement. Until that is approved, use a sandbox/test number and do not promise that the platform can pay all customers' Meta charges directly.

## Architecture
- Web client: existing static app; add admin and tenant dashboards.
- Identity: Firebase Authentication.
- Tenant data: existing Firebase Realtime Database initially; enforce tenant membership in rules.
- Trusted backend: Firebase Cloud Functions or Cloud Run. All Meta tokens, AI keys, payment secrets and webhook verification live server-side only.
- WhatsApp: official WhatsApp Business Platform Cloud API or an approved BSP, selected after billing/onboarding review.
- AI: provider adapter on the server, with per-tenant knowledge, language, usage limits and fallback.
- Payments: India payment gateway supporting subscriptions/UPI; webhook-confirmed payment state only.
- Monitoring: per-tenant message ledger, AI token/cost ledger, campaign audit log and alerts.

## Tenant data model (logical)
- businesses/{businessId}: owner, profile, industry, plan, status
- businessMembers/{businessId}/{uid}: role and membership status
- workspaces/{businessId}/profile
- workspaces/{businessId}/contacts/{contactId}: phone, name, source, consent status, consent timestamp/source, opt-out timestamp
- workspaces/{businessId}/conversations/{conversationId}: contact, channel, assignment, status
- workspaces/{businessId}/messages/{messageId}: direction, category, provider id, status, timestamps, estimated/actual cost
- workspaces/{businessId}/templates/{templateId}: locale, category, approval status, provider template id
- workspaces/{businessId}/campaigns/{campaignId}: audience, template, schedule, status, counts
- workspaces/{businessId}/usage/{period}/{entryId}: billable usage and cost
- workspaces/{businessId}/invoices/{invoiceId}: plan fee, usage fee, taxes, payment status
- platform/tenants/{businessId}: platform operator view and account status (server-only)
- platform/providerLedger/{entryId}: provider cost and reconciliation (server-only)

## Mandatory controls
1. Tenant isolation: a user must never read or write another tenant's records.
2. Privileged actions and platform-wide records are server-only.
3. Verify Meta webhook signatures/tokens and make webhook processing idempotent.
4. Never expose provider access tokens, AI API keys, payment secrets or service-account credentials in browser code.
5. Record opt-in evidence, source, timestamp and purpose. Unknown consent is not permission.
6. Enforce opt-outs and suppression lists before every campaign send.
7. Use approved templates for business-initiated messages where required; enforce WhatsApp messaging windows and category rules.
8. Apply rate limits, spend caps, campaign previews, confirmation steps and per-tenant usage limits.
9. Reconcile estimated usage with provider invoices before final customer billing.
10. Provide human handover and clear AI disclosure where appropriate.

## India language coverage
The customer UI and AI response pipeline must support English and the 22 scheduled Indian languages. Language availability does not guarantee equal model quality. Each language needs reviewed UI strings, sample prompts, safety tests and native-speaker QA before being advertised as fully supported.

## Release gates
- Gate A: confirm provider/Meta onboarding and central billing model.
- Gate B: backend, webhook verification, tenant isolation and emulator/security tests.
- Gate C: sandbox number, template approval and opt-in/opt-out tests.
- Gate D: payment gateway, tax invoice configuration, refund/dispute workflow and cost reconciliation.
- Gate E: limited pilot with internal/test tenants, then gradual public onboarding.

## Current status
This document records the approved product architecture. Existing repository code is an early prototype: Firebase Auth/workspace creation is connected, while lead/campaign data is browser-local, AI replies are template-based, and no live WhatsApp sending or billing is implemented yet.
