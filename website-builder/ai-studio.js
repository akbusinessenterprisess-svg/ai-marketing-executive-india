import { auth, app, googleProvider } from "../firebase.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";

const WORKER_URL = "https://digital-business-ai-brain.akbusinessenterprisess.workers.dev";
const $ = (id) => document.getElementById(id);
const functions = getFunctions(app);
const createWebsiteClientDemo = httpsCallable(functions, "createWebsiteClientDemo");
const listWebsiteClientDemos = httpsCallable(functions, "listWebsiteClientDemos");
const convertApprovedWebsiteDemo = httpsCallable(functions, "convertApprovedWebsiteDemo");
let currentWebsite = null;

function showMessage(id, message) { $(id).textContent = message; }
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function validColor(value, fallback) { return /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : fallback; }

async function checkOwner(user) {
  if (!user) return false;
  const token = await user.getIdTokenResult(true);
  return token.claims.email_verified === true &&
    String(token.claims.email || "").toLowerCase() === "akbusinessenterprisess@gmail.com";
}
function setView(isOwner, message = "") {
  $("authPanel").hidden = isOwner;
  $("studioPanel").hidden = !isOwner;
  if (message) showMessage("authMessage", message);
}
onAuthStateChanged(auth, async (user) => {
  if (!user) { setView(false); return; }
  try {
    if (await checkOwner(user)) { setView(true); refreshDemos(); }
    else { await signOut(auth); setView(false, "This account does not have Super Admin access."); }
  } catch (error) { setView(false, error.message || "Unable to verify account permissions."); }
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("authMessage", "Signing in...");
  try { await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); }
  catch (error) { showMessage("authMessage", error.message); }
});
$("googleLogin").addEventListener("click", async () => {
  showMessage("authMessage", "Opening Google sign in...");
  try { await signInWithPopup(auth, googleProvider); }
  catch (error) { showMessage("authMessage", error.message); }
});
$("signOut").addEventListener("click", () => signOut(auth));

$("businessForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const user = auth.currentUser;
  if (!user || !(await checkOwner(user))) { setView(false, "Please sign in with the owner account."); return; }
  const payload = {
    mode: "website",
    businessProfile: [
      "Business: " + $("businessName").value.trim(),
      "Category: " + $("category").value.trim(),
      "Location: " + $("location").value.trim(),
      "Phone/WhatsApp: " + $("phone").value.trim(),
      "Email: " + $("businessEmail").value.trim(),
      "Services/products: " + $("services").value.trim(),
      "Additional details: " + $("details").value.trim(),
      "Language: " + $("language").value
    ].join("\n"),
    message: "Generate a complete responsive small-business website content object in " + $("language").value + ". Return JSON only with keys: businessName, tagline, heroTitle, heroText, aboutTitle, aboutText, services (array of objects with name and description), primaryColor, secondaryColor, ctaText, contactText, phone, email, location, seoTitle, seoDescription. Do not include HTML, scripts, markdown, or invented contact details. Use empty strings when details are missing."
  };
  $("generate").disabled = true;
  showMessage("generationMessage", "Generating the website draft...");
  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + await user.getIdToken() },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || ("AI service returned HTTP " + response.status));
    }
    let website = result.website || result.data || null;
    if (!website && typeof result.reply === "string") {
      const cleaned = result.reply.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();
      website = JSON.parse(cleaned);
    }
    if (!website || typeof website !== "object" || !Array.isArray(website.services)) {
      throw new Error("The AI service did not return the expected website JSON. The Worker website mode may not be installed yet.");
    }
    currentWebsite = website;
    renderPreview(website);
    $("previewPanel").hidden = false;
    showMessage("generationMessage", "Draft generated. Review it below; nothing has been published.");
    $("previewPanel").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showMessage("generationMessage", error.message || "Could not generate the draft.");
  } finally { $("generate").disabled = false; }
});


$("createClientDemo").addEventListener("click", async () => {
  if (!currentWebsite) return;
  $("createClientDemo").disabled = true;
  showMessage("generationMessage", "Creating secure customer demo link...");
  try {
    const result = await createWebsiteClientDemo({ website: currentWebsite });
    $("demoLink").value = result.data.url;
    $("demoLinkPanel").hidden = false;
    showMessage("generationMessage", "Customer demo link created. It expires in 14 days.");
    await refreshDemos();
  } catch (error) {
    showMessage("generationMessage", error.message || "Could not create customer demo link.");
  } finally {
    $("createClientDemo").disabled = false;
  }
});
$("copyDemoLink").addEventListener("click", async () => {
  if (!$("demoLink").value) return;
  await navigator.clipboard.writeText($("demoLink").value);
  showMessage("generationMessage", "Customer demo link copied.");
});

async function refreshDemos() {
  if (!auth.currentUser) return;
  $("demoList").textContent = "Loading demos...";
  try {
    const result = await listWebsiteClientDemos();
    const demos = result.data.demos || [];
    $("demoList").replaceChildren();
    if (!demos.length) {
      $("demoList").textContent = "No customer demos created yet.";
      return;
    }
    for (const demo of demos) {
      const row = document.createElement("div");
      row.className = "demo-row";
      row.style.cssText = "display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid #e5eaf2;flex-wrap:wrap";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = demo.businessName;
      const status = document.createElement("div");
      status.textContent = "Status: " + demo.status.replaceAll("_", " ") + (demo.feedback ? " · Feedback: " + demo.feedback : "");
      info.append(name, status);
      row.append(info);
      if (demo.status === "approved") {
        const activate = document.createElement("button");
        activate.type = "button";
        activate.className = "secondary small";
        activate.textContent = "Activate after payment";
        activate.addEventListener("click", () => activateApprovedDemo(demo.id));
        row.append(activate);
      } else if (demo.status === "converted") {
        const slug = document.createElement("span");
        slug.textContent = "Website draft created: " + demo.convertedSlug;
        row.append(slug);
      }
      $("demoList").append(row);
    }
  } catch (error) {
    $("demoList").textContent = error.message || "Could not load customer demos.";
  }
}
$("refreshDemos").addEventListener("click", refreshDemos);

async function activateApprovedDemo(demoId) {
  const customerEmail = prompt("Enter the customer's Website Builder account email:");
  if (!customerEmail) return;
  const durationInput = prompt("Rental period: enter 30 for ₹499 or 365 for ₹2,999.", "30");
  const durationDays = Number(durationInput);
  if (![30, 365].includes(durationDays)) {
    showMessage("generationMessage", "Choose 30 or 365 days.");
    return;
  }
  const paymentReference = prompt("Enter UPI / payment reference (optional):") || "";
  if (!confirm("Confirm you have received payment and activate this approved website for " + durationDays + " days?")) return;
  try {
    const result = await convertApprovedWebsiteDemo({ demoId, customerEmail, durationDays, paymentReference, paymentConfirmed: true });
    showMessage("generationMessage", "Customer website draft created. Rental active until " + new Date(result.data.expiresAt).toLocaleDateString() + ". The customer can now sign in and publish.");
    await refreshDemos();
  } catch (error) {
    showMessage("generationMessage", error.message || "Could not activate the approved demo.");
  }
}

function renderPreview(site) {
  const primary = validColor(site.primaryColor, "#172554");
  const secondary = validColor(site.secondaryColor, "#e0e7ff");
  const services = site.services.slice(0, 12).map((item) =>
    '<article class="service"><h3>' + escapeHtml(item.name) + '</h3><p>' + escapeHtml(item.description) + '</p></article>'
  ).join("");
  const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(site.seoTitle || site.businessName)}</title><meta name="description" content="${escapeHtml(site.seoDescription || "")}"><style>
  *{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#182033;line-height:1.6}.hero{padding:70px 7%;background:${primary};color:white}.hero h1{font-size:clamp(34px,6vw,60px);max-width:800px;line-height:1.1;margin:12px 0}.hero p{max-width:680px;font-size:18px}.btn{display:inline-block;background:${secondary};color:#172033;padding:12px 20px;border-radius:7px;text-decoration:none;font-weight:bold;margin-top:12px}.content{max-width:1100px;margin:auto;padding:45px 24px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}.service{padding:22px;border-radius:12px;background:#f1f4fa}.contact{background:#f1f4fa}.brand{font-weight:bold;letter-spacing:.3px}
  </style></head><body><header class="hero"><div class="brand">${escapeHtml(site.businessName)}</div><h1>${escapeHtml(site.heroTitle || site.tagline)}</h1><p>${escapeHtml(site.heroText || site.tagline)}</p><a class="btn" href="#contact">${escapeHtml(site.ctaText || "Contact us")}</a></header><section class="content"><h2>${escapeHtml(site.aboutTitle || "About us")}</h2><p>${escapeHtml(site.aboutText || "")}</p></section><section class="content"><h2>Our services</h2><div class="cards">${services}</div></section><section id="contact" class="content contact"><h2>Get in touch</h2><p>${escapeHtml(site.contactText || "")}</p><p>${escapeHtml(site.phone || "")}</p><p>${escapeHtml(site.email || "")}</p><p>${escapeHtml(site.location || "")}</p></section></body></html>`;
  $("preview").srcdoc = page;
}
$("copyDraft").addEventListener("click", async () => {
  if (!currentWebsite) return;
  await navigator.clipboard.writeText(JSON.stringify(currentWebsite, null, 2));
  showMessage("generationMessage", "Website draft JSON copied.");
});
