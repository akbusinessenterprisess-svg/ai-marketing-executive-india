# Super Admin operations

The admin interface is at website-builder/admin.html. It does not grant privileges from browser code. It requires Firebase Authentication custom claims role=super_admin and platformOwner=true.

Two callable functions were added to functions/index.js:
- listWebsiteCustomers: returns up to 100 website-builder customer accounts and their site/subscription status.
- activateWebsiteSubscription: activates a 30-day ₹499 starter subscription after the Super Admin confirms payment.

Both functions require App Check and the Super Admin custom claim. They must be deployed to Firebase before the admin page can work. The existing one-time bootstrapSuperAdmin callable and its secret procedure are documented in the root SUPER_ADMIN_ACTIVATION.md. Do not put the bootstrap secret into a public HTML file or GitHub.

Deployment must be performed by an operator authenticated to the correct Firebase project after confirming billing and App Check configuration:
- npm --prefix functions install
- firebase deploy --only functions:listWebsiteCustomers,functions:activateWebsiteSubscription

Then deploy the updated Realtime Database and Storage rules. The website subscriptions are written only by the Admin SDK; the browser cannot activate itself. Expired subscriptions are treated as inactive by the website editor.
