const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");

initializeApp();
const bootstrapSecret = defineSecret("SUPER_ADMIN_BOOTSTRAP_SECRET");

const OWNER_EMAIL = "akbusinessenterprisess@gmail.com";
const OWNER_PHONE = "+919920360237";
const PROJECT_DATABASE_URL =
  "https://ai-marketing-executive-india-default-rtdb.asia-southeast1.firebasedatabase.app";

exports.bootstrapSuperAdmin = onCall(
  { secrets: [bootstrapSecret], enforceAppCheck: true },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in first.");
    }

    const token = request.auth.token;
    if (
      String(token.email || "").toLowerCase() !== OWNER_EMAIL ||
      token.email_verified !== true ||
      token.phone_number !== OWNER_PHONE
    ) {
      throw new HttpsError(
        "permission-denied",
        "The signed-in account must have the approved verified email and mobile number."
      );
    }

    const suppliedSecret = String(request.data?.bootstrapSecret || "");
    if (
      !suppliedSecret ||
      suppliedSecret.length < 32 ||
      suppliedSecret !== bootstrapSecret.value()
    ) {
      throw new HttpsError("permission-denied", "Invalid bootstrap authorization.");
    }

    const db = getDatabase(PROJECT_DATABASE_URL);
    const lockRef = db.ref("platformControl/superAdminBootstrapUid");
    const lock = await lockRef.transaction((current) => current || request.auth.uid);
    if (!lock.committed || lock.snapshot.val() !== request.auth.uid) {
      throw new HttpsError("already-exists", "Super Admin bootstrap has already been completed.");
    }

    const user = await getAuth().getUser(request.auth.uid);
    await getAuth().setCustomUserClaims(request.auth.uid, {
      ...(user.customClaims || {}),
      role: "super_admin",
      platformOwner: true
    });

    await db.ref("platformControl/superAdmin").set({
      uid: request.auth.uid,
      email: OWNER_EMAIL,
      phone: OWNER_PHONE,
      role: "super_admin",
      activatedAt: Date.now()
    });

    return { success: true, role: "super_admin" };
  }
);
