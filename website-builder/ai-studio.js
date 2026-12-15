import { auth, app, googleProvider } from "../firebase.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const WORKER_URL = "https://digital-business-ai-brain.akbusinessenterprisess.workers.dev";
const $ = (id) => document.getElementById(id);
let currentWebsite = null;
let verifiedOwnerUser = null;

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, data: reader.result });
    reader.onerror = () => reject(new Error("Could not read one of the selected photos."));
    reader.readAsDataURL(file);
  });
}
function safeHttpUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:" ? url.href : ""; }
  catch { return ""; }
}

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
  if (!user) { verifiedOwnerUser = null; setView(false); return; }
  try {
    if (await checkOwner(user)) { verifiedOwnerUser = user; setView(true); }
    else { verifiedOwnerUser = null; await signOut(auth); setView(false, "Please sign in with the verified owner email address."); }
  } catch (error) { verifiedOwnerUser = null; setView(false, error.message || "Unable to verify account permissions."); }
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

$("businessForm").addEventListener("invalid", () => {
  showMessage("generationMessage", "Please complete the required fields: business name, category and services/products.");
}, true);

$("businessForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("generate");
  button.disabled = true;
  showMessage("generationMessage", "Checking owner access...");

  try {
    const user = verifiedOwnerUser || auth.currentUser;
    if (!user) {
      setView(false, "Your sign-in is not active. Please sign in again.");
      throw new Error("Please sign in again with the verified owner account.");
    }

    const isOwner = await checkOwner(user);
    if (!isOwner) {
      verifiedOwnerUser = null;
      await signOut(auth);
      setView(false, "Please sign in with the verified owner account.");
      throw new Error("Owner verification failed. Please sign in again with the verified owner email.");
    }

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

    showMessage("generationMessage", "Connecting to the AI service. Please wait...");
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 65000);

    let response;
    try {
      response = await fetch(WORKER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + await user.getIdToken()
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || ("AI service returned HTTP " + response.status + ". Please try again."));
    }

    const website = result.website || result.data || null;
    if (!website || typeof website !== "object" || !Array.isArray(website.services) || website.services.length < 3) {
      throw new Error("The AI service responded, but its website draft was incomplete. Please try again.");
    }

    const photoFiles = Array.from($("businessPhotos").files || []);
    if (photoFiles.length > 8) throw new Error("Please upload no more than 8 photos.");
    if (photoFiles.some(file => !file.type.startsWith("image/") || file.size > 5 * 1024 * 1024)) {
      throw new Error("Please use image files only, with each photo 5 MB or smaller.");
    }
    if (photoFiles.reduce((total, file) => total + file.size, 0) > 4 * 1024 * 1024) {
      throw new Error("For reliable publishing, keep the combined size of all photos under 4 MB.");
    }
    const socialLinks = {
      youtube: safeHttpUrl($("youtube").value.trim()),
      youtubeVideos: $("youtubeVideos").value.split(/\\r?\\n/).map(safeHttpUrl).filter(Boolean).slice(0, 10),
      instagram: safeHttpUrl($("instagram").value.trim()),
      facebook: safeHttpUrl($("facebook").value.trim()),
      whatsapp: safeHttpUrl($("whatsapp").value.trim()),
      linkedin: safeHttpUrl($("linkedin").value.trim()),
      twitter: safeHttpUrl($("twitter").value.trim()),
      tiktok: safeHttpUrl($("tiktok").value.trim()),
      pinterest: safeHttpUrl($("pinterest").value.trim()),
      googleBusiness: safeHttpUrl($("googleBusiness").value.trim())
    };
    website.photos = await Promise.all(photoFiles.map(readImage));
    website.socialLinks = socialLinks;
    currentWebsite = website;
    renderPreview(website);
    $("previewPanel").hidden = false;
    showMessage("generationMessage", "Website draft generated successfully. Review the preview below.");
    $("previewPanel").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    console.error("Website generation failed:", error);
    const message = error.name === "AbortError"
      ? "The AI service took too long to respond. Please try again."
      : error instanceof TypeError
      ? "Could not connect to the AI service. Check your internet connection and try again."
      : (error.message || "Could not generate the website draft.");
    showMessage("generationMessage", message);
  } finally {
    button.disabled = false;
  }
});


function renderPreview(site) {
  const primary = validColor(site.primaryColor, "#172554");
  const secondary = validColor(site.secondaryColor, "#e0e7ff");
  const services = site.services.slice(0, 12).map((item) =>
    '<article class="service"><h3>' + escapeHtml(item.name) + '</h3><p>' + escapeHtml(item.description) + '</p></article>'
  ).join("");
  const photos = (site.photos || []).map(photo => '<img src="' + photo.data + '" alt="' + escapeHtml(photo.name) + '" loading="lazy">').join("");
  const socialLabels = { youtube: "YouTube", instagram: "Instagram", facebook: "Facebook", whatsapp: "WhatsApp", linkedin: "LinkedIn", twitter: "X", tiktok: "TikTok", pinterest: "Pinterest", googleBusiness: "Google Business Profile" };
  const links = Object.entries(site.socialLinks || {}).filter(([key, value]) => key !== "youtubeVideos" && value).map(([key, value]) => '<a href="' + escapeHtml(value) + '" target="_blank" rel="noopener noreferrer">' + socialLabels[key] + '</a>').join(" ");
  const videoLinks = (site.socialLinks?.youtubeVideos || []).map((url, i) => '<p><a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Watch YouTube video ' + (i + 1) + '</a></p>').join("");
  const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(site.seoTitle || site.businessName)}</title><meta name="description" content="${escapeHtml(site.seoDescription || "")}"><style>
  *{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#182033;line-height:1.6}.hero{padding:70px 7%;background:${primary};color:white}.hero h1{font-size:clamp(34px,6vw,60px);max-width:800px;line-height:1.1;margin:12px 0}.hero p{max-width:680px;font-size:18px}.btn{display:inline-block;background:${secondary};color:#172033;padding:12px 20px;border-radius:7px;text-decoration:none;font-weight:bold;margin-top:12px}.content{max-width:1100px;margin:auto;padding:45px 24px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}.service{padding:22px;border-radius:12px;background:#f1f4fa}.contact{background:#f1f4fa}.brand{font-weight:bold;letter-spacing:.3px}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}.gallery img{width:100%;height:220px;object-fit:cover;border-radius:12px}.social a{display:inline-block;margin:6px 10px 6px 0;color:#174ea6}
  </style></head><body><header class="hero"><div class="brand">${escapeHtml(site.businessName)}</div><h1>${escapeHtml(site.heroTitle || site.tagline)}</h1><p>${escapeHtml(site.heroText || site.tagline)}</p><a class="btn" href="#contact">${escapeHtml(site.ctaText || "Contact us")}</a></header><section class="content"><h2>${escapeHtml(site.aboutTitle || "About us")}</h2><p>${escapeHtml(site.aboutText || "")}</p></section>${photos ? '<section class="content"><h2>Our Photos</h2><div class="gallery">' + photos + '</div></section>' : ''}<section class="content"><h2>Our services</h2><div class="cards">${services}</div></section>${videoLinks ? '<section class="content"><h2>Videos</h2>' + videoLinks + '</section>' : ''}<section class="content social"><h2>Connect with us</h2>${links}</section><section id="contact" class="content contact"><h2>Get in touch</h2><p>${escapeHtml(site.contactText || "")}</p><p>${escapeHtml(site.phone || "")}</p><p>${escapeHtml(site.email || "")}</p><p>${escapeHtml(site.location || "")}</p></section></body></html>`;
  $("preview").srcdoc = page;
}

function businessSiteKey(name) {
  const slug = String(name || "client-website").toLowerCase()
    .normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "client-website";
  return "netlify-site-" + slug;
}

$("publishWebsite").addEventListener("click", async () => {
  if (!currentWebsite) return;
  const button = $("publishWebsite");
  button.disabled = true;
  $("publishedLink").hidden = true;
  showMessage("publishMessage", "Checking owner access and preparing your website...");
  try {
    const user = verifiedOwnerUser || auth.currentUser;
    if (!user || !(await checkOwner(user))) throw new Error("Please sign in again with the verified owner account.");
    const html = $("preview").srcdoc || "";
    const size = new TextEncoder().encode(html).length;
    if (size > 6 * 1024 * 1024) throw new Error("This website is over 6 MB. Reduce the number or size of photos and try again.");
    let siteId = "";
    try { siteId = localStorage.getItem(businessSiteKey(currentWebsite.businessName)) || ""; } catch {}
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + await user.getIdToken()
      },
      body: JSON.stringify({
        mode: "publish",
        businessName: currentWebsite.businessName,
        siteId,
        html
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.url || !result.siteId) {
      throw new Error(result.error || ("Publishing failed (HTTP " + response.status + ")."));
    }
    try { localStorage.setItem(businessSiteKey(currentWebsite.businessName), result.siteId); } catch {}
    const link = $("publishedLink");
    link.href = result.url;
    link.textContent = "Open live website: " + result.url;
    link.hidden = false;
    $("publishStatus").textContent = "Published";
    showMessage("publishMessage", "Website published successfully. Your live link is ready.");
  } catch (error) {
    showMessage("publishMessage", error.message || "Could not publish the website. Please try again.");
  } finally {
    button.disabled = false;
  }
});

$("downloadWebsite").addEventListener("click", () => {
  if (!currentWebsite) return;
  const html = $("preview").srcdoc || "";
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = (currentWebsite.businessName || "client-website")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "client-website";
  link.href = url;
  link.download = safeName + ".html";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showMessage("generationMessage", "Website HTML downloaded. Open it in a browser or upload it to your hosting.");
});
$("copyDraft").addEventListener("click", async () => {
  if (!currentWebsite) return;
  await navigator.clipboard.writeText(JSON.stringify(currentWebsite, null, 2));
  showMessage("generationMessage", "Website draft JSON copied.");
});
