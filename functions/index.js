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


const crypto = require("node:crypto");
const demoIdentityPepper = defineSecret("DEMO_IDENTITY_PEPPER");
const DEMO_DURATION_MS = 48 * 60 * 60 * 1000;

function demoHash(value) {
  return crypto.createHmac("sha256", demoIdentityPepper.value())
    .update(String(value).trim().toLowerCase())
    .digest("hex");
}

function normalizeWebsite(value) {
  if (!value) return "";
  let url;
  try {
    url = new URL(value.includes("://") ? value : "https://" + value);
  } catch {
    throw new HttpsError("invalid-argument", "Enter a valid business website.");
  }
  const host = url.hostname.toLowerCase().replace(/^www\\./, "");
  if (!host || host.includes(" ") || host === "localhost") {
    throw new HttpsError("invalid-argument", "Enter a valid public business website.");
  }
  return host;
}

exports.createAutomaticDemo = onCall(
  { secrets: [demoIdentityPepper], enforceAppCheck: true },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Create an account or sign in first.");
    }

    const token = request.auth.token;
    const email = String(token.email || "").trim().toLowerCase();
    const phone = String(token.phone_number || "").trim();
    if (!email || token.email_verified !== true || !phone) {
      throw new HttpsError(
        "failed-precondition",
        "Verify your email and mobile number before starting the free demo."
      );
    }

    const businessName = String(request.data?.businessName || "").trim();
    const category = String(request.data?.category || "").trim();
    const city = String(request.data?.city || "").trim();
    const website = normalizeWebsite(String(request.data?.website || "").trim());
    if (businessName.length < 2 || businessName.length > 100 ||
        category.length < 2 || category.length > 80 ||
        city.length < 2 || city.length > 100) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a business name, category and city to start the demo."
      );
    }

    const uid = request.auth.uid;
    const emailKey = "email_" + demoHash(email);
    const phoneKey = "phone_" + demoHash(phone);
    const businessIdentity = website
      ? "website:" + website
      : "business:" + businessName.replace(/[^a-z0-9]/g, "") + "|" +
        category.replace(/[^a-z0-9]/g, "") + "|" + city.replace(/[^a-z0-9]/g, "");
    const businessKey = "business_" + demoHash(businessIdentity);
    const claimsRef = getDatabase(PROJECT_DATABASE_URL).ref("platformDemoClaims");
    const businessId = getDatabase(PROJECT_DATABASE_URL).ref("businesses").push().key;
    const now = Date.now();
    const claim = {
      uid, businessId, createdAt: now,
      emailKey, phoneKey, businessKey
    };

    // A single transaction reserves all three identities together, avoiding
    // races where simultaneous registrations obtain multiple free trials.
    const reservation = await claimsRef.transaction((current) => {
      const claims = current || {};
      if (claims[emailKey] || claims[phoneKey] || claims[businessKey]) return;
      claims[emailKey] = claim;
      claims[phoneKey] = claim;
      claims[businessKey] = claim;
      return claims;
    });

    if (!reservation.committed) {
      throw new HttpsError(
        "already-exists",
        "A free demo has already been used for this email, mobile number or matching business. Please sign in to your existing account or choose a subscription."
      );
    }

    const db = getDatabase(PROJECT_DATABASE_URL);
    const expiresAt = now + DEMO_DURATION_MS;
    try {
      const updates = {};
      updates[`businesses/${businessId}`] = {
        name: businessName, ownerUid: uid, createdAt: now, status: "active"
      };
      updates[`businessMembers/${businessId}/${uid}`] = {
        role: "owner", status: "active", createdAt: now
      };
      updates[`userBusinesses/${uid}/${businessId}`] = true;
      updates[`workspaces/${businessId}/profile`] = {
        businessName, category, city, website: website || null, createdAt: now
      };
      updates[`platformDemos/${businessId}`] = {
        ownerUid: uid, businessName, category, city, website: website || null,
        status: "active", plan: "demo", startedAt: now, expiresAt,
        limits: {
          interactions: 50, prospectRecords: 20,
          marketingDrafts: 5, customerCareSimulations: 10
        },
        usage: {
          interactions: 0, prospectRecords: 0,
          marketingDrafts: 0, customerCareSimulations: 0
        }
      };
      await db.ref().update(updates);
      return { success: true, businessId, startedAt: now, expiresAt, durationHours: 48 };
    } catch (error) {
      await claimsRef.transaction((current) => {
        if (!current) return current;
        for (const key of [emailKey, phoneKey, businessKey]) {
          if (current[key]?.businessId === businessId) delete current[key];
        }
        return current;
      });
      console.error("Automatic demo workspace creation failed", error);
      throw new HttpsError("internal", "We could not create the demo workspace. Please try again.");
    }
  }
);


// Website Builder subscription administration. Only the verified Super Admin
// custom claim can list customer accounts or activate a paid subscription.

exports.verifyWebsiteStudioOwner = onCall(async (request) => {
  if (!request.auth || request.auth.token.role !== "super_admin" ||
      request.auth.token.platformOwner !== true) {
    throw new HttpsError("permission-denied", "Super Admin access is required.");
  }
  return { authorized: true };
});

exports.listWebsiteCustomers = onCall(
  async (request) => {
    if (!request.auth || request.auth.token.role !== "super_admin" ||
        request.auth.token.platformOwner !== true) {
      throw new HttpsError("permission-denied", "Super Admin access is required.");
    }
    const db = getDatabase(PROJECT_DATABASE_URL);
    const [sitesSnap, subsSnap] = await Promise.all([
      db.ref("websiteBuilderUsers").get(),
      db.ref("websiteSubscriptions").get()
    ]);
    const sitesByUser = sitesSnap.val() || {};
    const subsByUser = subsSnap.val() || {};
    const uids = Object.keys(sitesByUser).slice(0, 100);
    const customers = await Promise.all(uids.map(async (uid) => {
      let user = null;
      try { user = await getAuth().getUser(uid); } catch (error) {}
      const siteMap = sitesByUser[uid]?.sites || {};
      return {
        uid,
        email: user?.email || "",
        displayName: user?.displayName || "",
        websites: Object.entries(siteMap).map(([slug, site]) => ({
          slug, name: site.name || slug
        })),
        subscription: subsByUser[uid] || { status: "inactive" }
      };
    }));
    return { customers, truncated: Object.keys(sitesByUser).length > 100 };
  }
);

exports.activateWebsiteSubscription = onCall(
  async (request) => {
    if (!request.auth || request.auth.token.role !== "super_admin" ||
        request.auth.token.platformOwner !== true) {
      throw new HttpsError("permission-denied", "Super Admin access is required.");
    }
    const uid = String(request.data?.uid || "").trim();
    const reference = String(request.data?.paymentReference || "").trim().slice(0, 100);
    if (!uid || uid.length > 128) {
      throw new HttpsError("invalid-argument", "A valid customer account is required.");
    }
    const durationDays = Number(request.data?.durationDays || 30);
    if (![30, 90, 180, 365].includes(durationDays)) {
      throw new HttpsError("invalid-argument", "Choose 30, 90, 180 or 365 days.");
    }
    try { await getAuth().getUser(uid); }
    catch (error) { throw new HttpsError("not-found", "Customer account was not found."); }
    const now = Date.now();
    const expiresAt = now + durationDays * 24 * 60 * 60 * 1000;
    await getDatabase(PROJECT_DATABASE_URL).ref("websiteSubscriptions/" + uid).set({
      status: "active",
      plan: "starter",
      amountINR: durationDays === 30 ? 499 : null,
      durationDays,
      startedAt: now,
      expiresAt,
      paymentReference: reference || null,
      activatedBy: request.auth.uid,
      updatedAt: now
    });
    return { success: true, uid, status: "active", expiresAt };
  }
);


// Website drafts are written only through this callable. This prevents a
// customer from changing ownerUid or published directly from the browser.
function requireSignedIn(request) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  return request.auth.uid;
}

function cleanWebsiteInput(data) {
  const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const slug = text(data.slug, 45);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new HttpsError("invalid-argument", "Enter a valid website address.");
  }
  const services = Array.isArray(data.services)
    ? data.services.slice(0, 30).map(item => text(item, 180)).filter(Boolean)
    : [];
  return {
    slug,
    businessName: text(data.businessName, 70),
    tagline: text(data.tagline, 120),
    about: text(data.about, 1500),
    phone: text(data.phone, 20),
    whatsapp: text(data.whatsapp, 20),
    contactEmail: text(data.contactEmail, 120),
    address: text(data.address, 250),
    services,
    logoUrl: text(data.logoUrl, 1500),
    coverUrl: text(data.coverUrl, 1500)
  };
}

exports.saveWebsiteDraft = onCall(
  async (request) => {
    const uid = requireSignedIn(request);
    const data = cleanWebsiteInput(request.data || {});
    if (data.businessName.length < 2) {
      throw new HttpsError("invalid-argument", "Enter a business name.");
    }
    const db = getDatabase(PROJECT_DATABASE_URL);
    const siteRef = db.ref("websiteSites/" + data.slug);
    const existing = await siteRef.get();
    if (existing.exists() && existing.val().ownerUid !== uid) {
      throw new HttpsError("already-exists", "That website address is already taken.");
    }
    const userSitesRef = db.ref("websiteBuilderUsers/" + uid + "/sites");
    const userSites = await userSitesRef.get();
    const siteMap = userSites.val() || {};
    if (!existing.exists() && Object.keys(siteMap).length >= 1) {
      throw new HttpsError("resource-exhausted", "The starter plan includes one website per customer.");
    }
    const now = Date.now();
    const previous = existing.val() || {};
    const site = {
      ...previous,
      ...data,
      // Keep AI-generated sections that are not part of the simple editor form.
      // The editable About field takes precedence when the customer changes it.
      aboutText: data.about || previous.aboutText || "",
      ownerUid: uid,
      createdAt: previous.createdAt || now,
      updatedAt: now,
      published: previous.published === true,
      publishedAt: previous.publishedAt || null
    };
    await db.ref().update({
      ["websiteSites/" + data.slug]: site,
      ["websiteBuilderUsers/" + uid + "/sites/" + data.slug]: {
        name: data.businessName,
        updatedAt: now
      }
    });
    return { success: true, slug: data.slug, published: site.published };
  }
);

exports.publishWebsite = onCall(
  async (request) => {
    const uid = requireSignedIn(request);
    const slug = String(request.data?.slug || "").trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new HttpsError("invalid-argument", "Invalid website address.");
    }
    const db = getDatabase(PROJECT_DATABASE_URL);
    const [siteSnap, subscriptionSnap] = await Promise.all([
      db.ref("websiteSites/" + slug).get(),
      db.ref("websiteSubscriptions/" + uid).get()
    ]);
    if (!siteSnap.exists() || siteSnap.val().ownerUid !== uid) {
      throw new HttpsError("permission-denied", "You do not own this website.");
    }
    const subscription = subscriptionSnap.val() || {};
    if (subscription.status !== "active" || Number(subscription.expiresAt) <= Date.now()) {
      throw new HttpsError("failed-precondition", "An active subscription is required to publish.");
    }
    const now = Date.now();
    await db.ref("websiteSites/" + slug).update({
      published: true,
      publishedAt: now,
      updatedAt: now
    });
    return { success: true, slug, published: true };
  }
);

// Public read endpoint checks the subscription expiry on every website visit.
// This avoids relying on browser-side checks or scheduled billing jobs.
exports.getPublishedWebsite = onCall(
  async (request) => {
    const slug = String(request.data?.slug || "").trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new HttpsError("invalid-argument", "Invalid website address.");
    }
    const db = getDatabase(PROJECT_DATABASE_URL);
    const siteSnap = await db.ref("websiteSites/" + slug).get();
    if (!siteSnap.exists() || siteSnap.val().published !== true) {
      throw new HttpsError("not-found", "This website is not available.");
    }
    const site = siteSnap.val();
    const subscriptionSnap = await db.ref("websiteSubscriptions/" + site.ownerUid).get();
    const subscription = subscriptionSnap.val() || {};
    if (subscription.status !== "active" || Number(subscription.expiresAt) <= Date.now()) {
      throw new HttpsError("not-found", "This website subscription has expired.");
    }
    return { website: site };
  }
);


function requirePlatformOwner(request) {
  if (!request.auth || request.auth.token.role !== "super_admin" ||
      request.auth.token.platformOwner !== true) {
    throw new HttpsError("permission-denied", "Platform owner access is required.");
  }
  return request.auth.uid;
}

function demoText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalizeGeneratedWebsite(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpsError("invalid-argument", "Website content is missing.");
  }
  const services = Array.isArray(input.services)
    ? input.services.slice(0, 8).map(item => ({
        name: demoText(item?.name, 100),
        description: demoText(item?.description, 350)
      })).filter(item => item.name && item.description)
    : [];
  if (services.length < 3) {
    throw new HttpsError("invalid-argument", "The website needs at least three services.");
  }
  const color = value => /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : "#172554";
  return {
    businessName: demoText(input.businessName, 100),
    tagline: demoText(input.tagline, 180),
    heroTitle: demoText(input.heroTitle, 180),
    heroText: demoText(input.heroText, 500),
    aboutTitle: demoText(input.aboutTitle, 120),
    aboutText: demoText(input.aboutText, 900),
    services,
    primaryColor: color(input.primaryColor),
    secondaryColor: /^#[0-9a-fA-F]{6}$/.test(input.secondaryColor || "") ? input.secondaryColor : "#e0e7ff",
    ctaText: demoText(input.ctaText, 60) || "Contact us",
    contactText: demoText(input.contactText, 500),
    phone: demoText(input.phone, 80),
    email: demoText(input.email, 120),
    location: demoText(input.location, 180),
    seoTitle: demoText(input.seoTitle, 160),
    seoDescription: demoText(input.seoDescription, 300)
  };
}

function hashClientDemoToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

async function readClientDemo(db, id, token) {
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id || "") || !/^[a-f0-9]{64}$/.test(token || "")) {
    throw new HttpsError("invalid-argument", "This demo link is invalid.");
  }
  const ref = db.ref("websiteClientDemos/" + id);
  const snap = await ref.get();
  if (!snap.exists()) throw new HttpsError("not-found", "This demo link is no longer available.");
  const demo = snap.val();
  const expected = Buffer.from(demo.tokenHash || "");
  const supplied = Buffer.from(hashClientDemoToken(token));
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
    throw new HttpsError("permission-denied", "This demo link is invalid.");
  }
  if (Number(demo.expiresAt) <= Date.now()) {
    throw new HttpsError("deadline-exceeded", "This demo link has expired.");
  }
  return { ref, demo };
}

exports.createWebsiteClientDemo = onCall(
  async (request) => {
    const ownerUid = requirePlatformOwner(request);
    const website = normalizeGeneratedWebsite(request.data?.website);
    if (website.businessName.length < 2) {
      throw new HttpsError("invalid-argument", "Enter a valid business name.");
    }
    const db = getDatabase(PROJECT_DATABASE_URL);
    const ref = db.ref("websiteClientDemos").push();
    const id = ref.key;
    const token = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    await ref.set({
      ownerUid,
      website,
      tokenHash: hashClientDemoToken(token),
      status: "pending",
      createdAt: now,
      expiresAt: now + 14 * 24 * 60 * 60 * 1000,
      feedback: ""
    });
    return {
      success: true,
      id,
      expiresAt: now + 14 * 24 * 60 * 60 * 1000,
      url: "https://akbusinessenterprisess-svg.github.io/ai-marketing-executive-india/website-builder/demo.html?id=" +
        encodeURIComponent(id) + "&token=" + token
    };
  }
);

exports.getWebsiteClientDemo = onCall(async (request) => {
  const db = getDatabase(PROJECT_DATABASE_URL);
  const { demo } = await readClientDemo(
    db,
    String(request.data?.id || ""),
    String(request.data?.token || "")
  );
  return {
    website: demo.website,
    status: demo.status,
    feedback: demo.feedback || "",
    expiresAt: demo.expiresAt
  };
});

exports.respondWebsiteClientDemo = onCall(async (request) => {
  const db = getDatabase(PROJECT_DATABASE_URL);
  const { ref, demo } = await readClientDemo(
    db,
    String(request.data?.id || ""),
    String(request.data?.token || "")
  );
  if (demo.status !== "pending" && demo.status !== "changes_requested") {
    throw new HttpsError("failed-precondition", "This demo has already been finalized.");
  }
  const action = String(request.data?.action || "");
  if (!["approved", "changes_requested"].includes(action)) {
    throw new HttpsError("invalid-argument", "Choose approve or request changes.");
  }
  const feedback = demoText(request.data?.feedback, 1000);
  if (action === "changes_requested" && !feedback) {
    throw new HttpsError("invalid-argument", "Please describe the changes you need.");
  }
  await ref.update({
    status: action,
    feedback,
    respondedAt: Date.now()
  });
  return { success: true, status: action };
});

exports.listWebsiteClientDemos = onCall(
  async (request) => {
    const ownerUid = requirePlatformOwner(request);
    const snap = await getDatabase(PROJECT_DATABASE_URL)
      .ref("websiteClientDemos").orderByChild("ownerUid").equalTo(ownerUid).limitToLast(50).get();
    const demos = snap.val() || {};
    return {
      demos: Object.entries(demos).map(([id, item]) => ({
        id,
        businessName: item.website?.businessName || "Untitled",
        status: item.status || "pending",
        createdAt: item.createdAt || 0,
        expiresAt: item.expiresAt || 0,
        feedback: item.feedback || "",
        convertedSlug: item.convertedSlug || ""
      })).sort((a, b) => b.createdAt - a.createdAt)
    };
  }
);

exports.convertApprovedWebsiteDemo = onCall(
  async (request) => {
    const ownerUid = requirePlatformOwner(request);
    if (request.data?.paymentConfirmed !== true) {
      throw new HttpsError("failed-precondition", "Confirm that the customer's payment has been received.");
    }
    const id = String(request.data?.demoId || "");
    const email = demoText(request.data?.customerEmail, 160).toLowerCase();
    const durationDays = Number(request.data?.durationDays || 30);
    if (!email || ![30, 365].includes(durationDays)) {
      throw new HttpsError("invalid-argument", "Enter customer email and choose a valid rental period.");
    }
    const db = getDatabase(PROJECT_DATABASE_URL);
    const demoRef = db.ref("websiteClientDemos/" + id);
    const demoSnap = await demoRef.get();
    if (!demoSnap.exists() || demoSnap.val().ownerUid !== ownerUid) {
      throw new HttpsError("not-found", "Client demo was not found.");
    }
    const demo = demoSnap.val();
    if (Number(demo.expiresAt) <= Date.now()) {
      throw new HttpsError("deadline-exceeded", "This customer demo has expired. Create a new demo link.");
    }
    if (demo.status !== "approved") {
      throw new HttpsError("failed-precondition", "The customer must approve the demo before activation.");
    }
    let customer;
    try { customer = await getAuth().getUserByEmail(email); }
    catch (error) {
      throw new HttpsError("not-found", "Ask the customer to create a Website Builder account with this email first.");
    }
    if (customer.emailVerified !== true) {
      throw new HttpsError("failed-precondition", "The customer must verify their email address first.");
    }
    const uid = customer.uid;
    const userSitesRef = db.ref("websiteBuilderUsers/" + uid + "/sites");
    const userSitesSnap = await userSitesRef.get();
    if (userSitesSnap.exists() && Object.keys(userSitesSnap.val() || {}).length) {
      throw new HttpsError("already-exists", "This customer already has a website in the starter plan.");
    }
    const rawSlug = String(demo.website.businessName || "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 35);
    const baseSlug = rawSlug || ("client-" + id.slice(-8));
    let slug = baseSlug;
    let siteRef = db.ref("websiteSites/" + slug);
    let existingSite = await siteRef.get();
    if (existingSite.exists()) {
      // Keep business names readable while ensuring every customer's URL is unique.
      slug = (baseSlug.slice(0, 35) + "-" + id.slice(-6)).slice(0, 45);
      siteRef = db.ref("websiteSites/" + slug);
      existingSite = await siteRef.get();
      if (existingSite.exists()) {
        throw new HttpsError("already-exists", "Could not reserve a unique website address. Please create a new demo link.");
      }
    }
    const now = Date.now();
    const expiresAt = now + durationDays * 24 * 60 * 60 * 1000;
    const website = demo.website;
    const site = {
      ownerUid: uid,
      slug,
      businessName: website.businessName,
      tagline: website.tagline,
      about: website.aboutText,
      heroTitle: website.heroTitle,
      heroText: website.heroText,
      aboutTitle: website.aboutTitle,
      aboutText: website.aboutText,
      primaryColor: website.primaryColor,
      secondaryColor: website.secondaryColor,
      ctaText: website.ctaText,
      contactText: website.contactText,
      phone: website.phone,
      contactEmail: website.email,
      address: website.location,
      services: website.services.map(item => item.name + " — " + item.description),
      seoTitle: website.seoTitle,
      seoDescription: website.seoDescription,
      createdAt: now,
      updatedAt: now,
      published: false,
      publishedAt: null
    };
    const amountINR = durationDays === 30 ? 499 : 2999;
    const updates = {};
    updates["websiteSites/" + slug] = site;
    updates["websiteBuilderUsers/" + uid + "/sites/" + slug] = {
      name: website.businessName,
      updatedAt: now
    };
    updates["websiteSubscriptions/" + uid] = {
      status: "active",
      plan: durationDays === 30 ? "starter-monthly" : "starter-yearly",
      amountINR,
      durationDays,
      startedAt: now,
      expiresAt,
      paymentReference: demoText(request.data?.paymentReference, 100) || null,
      activatedBy: ownerUid,
      updatedAt: now
    };
    updates["websiteClientDemos/" + id + "/status"] = "converted";
    updates["websiteClientDemos/" + id + "/convertedSlug"] = slug;
    updates["websiteClientDemos/" + id + "/convertedUid"] = uid;
    await db.ref().update(updates);
    return { success: true, slug, uid, expiresAt, amountINR };
  }
);
