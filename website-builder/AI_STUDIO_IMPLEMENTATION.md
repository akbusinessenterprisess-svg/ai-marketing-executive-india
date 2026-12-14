# AI Website Studio — integration notes

This branch adds an owner-only AI Studio interface at `website-builder/ai-studio.html`. It uses the existing Firebase app and requires both custom claims:
- `role: "super_admin"`
- `platformOwner: true`

The page calls the existing Cloudflare Worker at `https://digital-business-ai-brain.akbusinessenterprisess.workers.dev` with `mode: "website"`, `message`, and `businessProfile`.

## Required Worker response

The Worker must support the new mode and return JSON in this shape:

```json
{
  "status": "success",
  "website": {
    "businessName": "Example Business",
    "tagline": "A short positioning line",
    "heroTitle": "A clear customer-focused headline",
    "heroText": "A short introduction",
    "aboutTitle": "About us",
    "aboutText": "Business introduction",
    "services": [{ "name": "Service", "description": "Description" }],
    "primaryColor": "#172554",
    "secondaryColor": "#e0e7ff",
    "ctaText": "Contact us",
    "contactText": "How customers can reach the business",
    "phone": "",
    "email": "",
    "location": "",
    "seoTitle": "Page title",
    "seoDescription": "Search description"
  }
}
```

The current production Worker supplied by the owner is chat-only. A compatible replacement script has now been added at `cloudflare-worker/worker.js`; deployment is a separate manual Cloudflare step and has not been performed. The replacement preserves chat mode and Gemini fallback while adding validated `mode: "website"` output. See `cloudflare-worker/README.md` before deploying.

## Current limitations (intentional)

- Generated preview is held in browser memory only.
- No client-shareable demo URL, customer approval workflow, payment confirmation, publishing, subscription renewal, or expiry automation is enabled by this first UI increment.
- The preview is sandboxed and uses escaped text; AI output is never inserted as executable HTML.
- The Worker does not yet verify Firebase ID tokens server-side; browser-side owner checks alone are not sufficient for a public endpoint. Add server-side owner verification before commercial launch.\n- No Firebase billing upgrade or paid service has been enabled.

Before commercial launch, secure publication must be moved to a trusted backend. Existing client-writable RTDB rules allow a site owner to set `published`, so do not treat the current browser-side publish control as a production security boundary.
