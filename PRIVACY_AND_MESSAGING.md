# Privacy, consent and messaging safeguards

This project is intended for Indian businesses first. This checklist is a product-design baseline, not legal advice.

## Contact records

For every contact, keep:
- where the details came from and when they were collected;
- what channel and purpose the person agreed to;
- when and how consent was obtained, where applicable;
- the current permission status;
- opt-out date, channel and reason, if provided.

A publicly visible phone number or email address is not automatically permission to send marketing messages.

## Sending rules

- Do not send marketing to contacts with unknown permission.
- Maintain a workspace-level and platform-level do-not-contact suppression process.
- Honour opt-outs promptly and prevent re-imports from silently re-enabling a suppressed contact.
- Use official, approved channel providers and follow their template, identity and rate-limit requirements.
- For WhatsApp, use the official WhatsApp Business Platform and required opt-in/template processes.
- For commercial SMS/voice in India, follow applicable TRAI/DLT requirements and registered sender/template rules.
- For email, use authenticated sending domains, clear sender identity, unsubscribe handling, and bounce/complaint suppression.
- Add human review and send limits before enabling bulk campaigns.

## Privacy controls

- Explain the purpose of collection and provide a privacy notice.
- Collect only fields needed for the service.
- Restrict each business to its own workspace and contacts.
- Provide access, correction, deletion and grievance workflows as applicable.
- Define retention periods and securely delete data when no longer needed.
- Keep audit records for access, exports, consent changes and campaign dispatch.
- Never put private API keys or service-account credentials in frontend code.

## Current prototype

The current website is a local browser prototype. It does not discover contacts, send messages, or connect to a cloud database. These safeguards must be implemented and tested before production messaging is enabled.
