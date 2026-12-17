# AI Call Assistant Platform — MVP architecture

## Product
A multi-tenant AI receptionist product inside Digital Business AI Technologies. Every client uses an existing Firebase business workspace and has a separate voice-assistant profile.

## Existing services reused
- Firebase Authentication: client sign-in.
- Firebase Realtime Database: workspace membership and per-business profile.
- Cloudflare Worker: secure server-side AI gateway (existing project); later extend with voice webhook endpoints.
- GitHub Pages: static client dashboard preview.

## MVP committed in this release
- `voice-platform/index.html`: dashboard UI.
- `voice-platform/app.js`: Firebase sign-in, owner workspace selection, per-workspace assistant profile save/load, local sample conversation.
- Assistant profile is stored at `workspaces/{businessId}/profile/voiceAssistant`, inside the existing owner/manager-protected profile node.
- The sample conversation is explicitly a local simulation. It does not make or receive telephone calls and does not claim to use live AI.

## Multi-tenant data shape
```json
{
  "workspaces": {
    "{businessId}": {
      "profile": {
        "businessName": "Example business",
        "createdAt": 0,
        "voiceAssistant": {
          "businessName": "Example business",
          "industry": "Professional services",
          "language": "auto",
          "services": "Verified service details",
          "pricing": "Confirmed prices or quote policy",
          "hours": "Business hours",
          "timezone": "Asia/Kolkata",
          "bookingRules": "Collect request; owner confirms availability",
          "faq": "Verified FAQs only",
          "greeting": "AI assistant disclosure greeting",
          "notifyPhone": "",
          "updatedAt": 0,
          "ownerUid": "Firebase UID"
        }
      }
    }
  }
}
```

## Next technical stages
1. Choose and approve the Indian telephony provider and voice-agent runtime.
2. Add a Cloudflare Worker inbound-call webhook. Verify provider signatures; never trust a browser-supplied tenant ID.
3. Map each assigned phone number to one business workspace on the server.
4. Load that workspace's approved knowledge profile and connect streaming speech recognition / synthesis.
5. Persist call metadata, transcripts only where lawful and disclosed, appointment requests, and call summaries in a server-authorized path.
6. Add rate limits, per-client minutes, consent/disclosure, do-not-call handling, retention/deletion controls, abuse protection and billing.
7. Test with a dedicated number before any customer launch.

## Safety and launch gates
- Assistant must clearly disclose that it is AI.
- Never claim an appointment is confirmed unless the calendar/owner confirms it.
- Do not invent prices, availability, guarantees or policies.
- Obtain appropriate notice/consent before recording or transcribing calls.
- Follow Indian telecom/anti-spam, privacy, and provider requirements. No outbound promotional calling in MVP.
- Do not activate any paid phone number or paid provider without the platform owner's explicit approval of costs.

## Status
Dashboard foundation only. No live call answering, provider credentials, call routing, recording, appointment calendar integration, or billing is activated yet.
