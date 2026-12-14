# Website Builder module

Separate customer website editor in the AI Marketing Executive repository.

- Dashboard: website-builder/
- Public site: website-builder/site.html?slug=your-business-slug
- Preview: add &preview=1

## Firebase data
- websiteSites/{slug}: public website content; public read, owner-only write.
- websiteBuilderUsers/{uid}/sites/{slug}: private list of the signed-in user's sites.
- websiteSubscriptions/{uid}: owner-readable status; client writes are denied. A trusted administrator backend must activate a paid account.

## Setup
1. Publish the updated root database.rules.json in Realtime Database → Rules.
2. Confirm Firebase Storage is enabled in the project.
3. Publish website-builder/storage.rules in Storage → Rules.
4. Add the actual website host to Authentication → Authorized domains.
5. Test customer isolation, uploads, preview and unauthorised writes before real customer onboarding.

## Launch limitations
The ₹499/month amount is a proposed starter price, not a connected payment plan. No payment gateway or recurring billing is connected. Publishing checks websiteSubscriptions/{uid}.status === active; customers cannot change that status themselves. A trusted super-admin backend is still needed to verify payments and activate accounts.

This first version is a one-page mini-site editor, not a drag-and-drop multi-page CMS. Image uploads are limited to JPG, PNG and WebP under 5 MB. Uploaded website images are publicly readable so public pages can display them; do not upload private documents here. Confirm Firebase Storage availability, plan requirements, storage costs, bandwidth and domain costs before selling. Do not promise unlimited hosting or traffic.
