import { auth, db, googleProvider } from "../firebase.js";
import { ref, push, set, update, onValue } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const WORKER_URL = "https://digital-business-ai-brain.akbusinessenterprisess.workers.dev";
const $ = (id) => document.getElementById(id);
let currentWebsite = null;
let verifiedOwnerUser = null;
let rentalRecords = {};
let stopRentalListener = null;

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
  if (!user) { verifiedOwnerUser = null; if (stopRentalListener) stopRentalListener(); stopRentalListener = null; setView(false); return; }
  try {
    if (await checkOwner(user)) { verifiedOwnerUser = user; setView(true); startRentalDashboard(user); }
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


function startRentalDashboard(user) {
  if (stopRentalListener) stopRentalListener();
  $("rentalDashboard").hidden = false;
  const clientsRef = ref(db, "websiteRentalClients/" + user.uid);
  stopRentalListener = onValue(clientsRef, snapshot => {
    rentalRecords = snapshot.val() || {};
    renderRentalDashboard();
  }, error => showMessage("rentalMessage", "Could not load rental records. Publish the updated Firebase database rules and try again."));
}

function renderRentalDashboard() {
  const entries = Object.entries(rentalRecords);
  const active = entries.filter(([, item]) => item.status !== "suspended");
  const pending = entries.filter(([, item]) => item.rentPaid !== true || !item.nextDue || Number(item.nextDue) <= Date.now());
  $("clientCount").textContent = String(entries.length);
  $("monthlyTotal").textContent = "₹" + (active.length * 299).toLocaleString("en-IN");
  $("pendingCount").textContent = String(pending.length);
  const body = $("rentalClients");
  body.replaceChildren();
  if (!entries.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.textContent = "No client websites published yet.";
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }
  for (const [id, item] of entries.sort((a,b) => String(a[1].businessName).localeCompare(String(b[1].businessName)))) {
    const row = document.createElement("tr");
    const name = document.createElement("td"); name.textContent = item.businessName || "Client";
    const urlCell = document.createElement("td");
    const link = document.createElement("a"); link.href = item.url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Open website"; urlCell.appendChild(link);
    const setup = document.createElement("td"); setup.textContent = item.setupPaid ? "₹399 · Paid" : "₹399 · Pending"; setup.className = item.setupPaid ? "status-paid" : "status-pending";
    const rentIsDue = !item.nextDue || Number(item.nextDue) <= Date.now();
    const rent = document.createElement("td"); rent.textContent = rentIsDue ? "₹299 · Due" : "₹299 · Paid"; rent.className = rentIsDue ? "status-pending" : "status-paid";
    const due = document.createElement("td"); due.textContent = item.nextDue ? new Date(item.nextDue).toLocaleDateString("en-IN") : "—";
    const action = document.createElement("td");
    const button = document.createElement("button"); button.type = "button"; button.dataset.clientId = id; button.textContent = "Record ₹299 received"; action.appendChild(button);
    row.append(name,urlCell,setup,rent,due,action); body.appendChild(row);
  }
}

$("rentalClients").addEventListener("click", async event => {
  const button = event.target.closest("button[data-client-id]");
  if (!button || !verifiedOwnerUser) return;
  button.disabled = true;
  try {
    const id = button.dataset.clientId;
    const item = rentalRecords[id];
    if (!item) throw new Error("Client record not found.");
    const now = Date.now();
    const dueBase = Math.max(now, Number(item.nextDue) || now);
    await update(ref(db, "websiteRentalClients/" + verifiedOwnerUser.uid + "/" + id), {
      rentPaid: true,
      lastPaymentAt: now,
      nextDue: dueBase + 30 * 24 * 60 * 60 * 1000,
      updatedAt: now
    });
    showMessage("rentalMessage", "Monthly rent recorded. The next renewal date has been extended by 30 days.");
  } catch (error) {
    showMessage("rentalMessage", error.message || "Could not update payment.");
  } finally {
    button.disabled = false;
  }
});

async function savePublishedRentalClient(site, published) {
  const user = verifiedOwnerUser || auth.currentUser;
  if (!user) throw new Error("Please sign in again before saving this client.");
  const root = "websiteRentalClients/" + user.uid;
  const existing = Object.entries(rentalRecords).find(([, item]) => item.siteId === published.siteId);
  const now = Date.now();
  const record = {
    businessName: String(site.businessName || "Client website").slice(0, 100),
    phone: String(site.phone || "").slice(0, 40),
    siteId: published.siteId,
    url: published.url,
    setupFee: 399,
    setupPaid: true,
    monthlyRent: 299,
    rentPaid: true,
    status: "active",
    nextDue: existing?.[1]?.nextDue || now + 30 * 24 * 60 * 60 * 1000,
    createdAt: existing?.[1]?.createdAt || now,
    updatedAt: now,
    lastPaymentAt: existing?.[1]?.lastPaymentAt || now
  };
  if (existing) await update(ref(db, root + "/" + existing[0]), record);
  else await set(push(ref(db, root)), record);
}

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
      message: "Act as a senior brand strategist, UX designer and web art director. Create an original, premium-quality website concept specifically for this business; do NOT use a generic one-layout-fits-all design. Study the business category, audience, services and location. Choose a fitting visual direction and page composition that feels distinctive for this exact business. Return JSON only with keys: businessName, category, tagline, heroTitle, heroText, aboutTitle, aboutText, services (array of 3 to 8 objects with name and description), primaryColor, secondaryColor, accentColor, backgroundColor, textColor, designStyle (one of editorial, luxury, bold, modern, playful, nature, corporate, minimal), layoutStyle (one of split, centered, immersive, asymmetric, grid), typographyStyle (one of elegant, geometric, friendly, classic, bold), heroStyle (one of image-led, color-block, split, typographic), sectionOrder (array chosen from about, services, gallery, highlights, testimonials, contact), highlights (array of 3 or 4 short objects with title and text), testimonials (array only if supplied by the owner; never invent customer quotes), ctaText, contactText, phone, email, location, seoTitle, seoDescription. Use the requested language " + $("language").value + " for all customer-facing copy. Design must match the industry: e.g. hospitality should feel appetising and welcoming, healthcare calm and trustworthy, real estate premium and image-led, education clear and reassuring, creative brands expressive. Choose a coordinated accessible color palette and strong typography. Do not include HTML, CSS, scripts, markdown, fake awards, fake reviews, fake statistics, or invented contact details. Use empty strings or empty arrays when details are missing."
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
      youtubeVideos: $("youtubeVideos").value.split(/\r?\n/).map(safeHttpUrl).filter(Boolean).slice(0, 10),
      instagram: safeHttpUrl($("instagram").value.trim()),
      facebook: safeHttpUrl($("facebook").value.trim()),
      whatsapp: safeHttpUrl($("whatsapp").value.trim()),
      linkedin: safeHttpUrl($("linkedin").value.trim()),
      twitter: safeHttpUrl($("twitter").value.trim()),
      tiktok: safeHttpUrl($("tiktok").value.trim()),
      pinterest: safeHttpUrl($("pinterest").value.trim()),
      googleBusiness: safeHttpUrl($("googleBusiness").value.trim())
    };
    website.category = $("category").value.trim();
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
  const esc = escapeHtml;
  const palette = {
    primary: validColor(site.primaryColor, "#17324d"),
    secondary: validColor(site.secondaryColor, "#e8eef4"),
    accent: validColor(site.accentColor, "#d97736"),
    background: validColor(site.backgroundColor, "#ffffff"),
    text: validColor(site.textColor, "#172033")
  };
  const styles = ["editorial","luxury","bold","modern","playful","nature","corporate","minimal"];
  const design = styles.includes(site.designStyle) ? site.designStyle : "modern";
  const layouts = ["split","centered","immersive","asymmetric","grid"];
  const layout = layouts.includes(site.layoutStyle) ? site.layoutStyle : "split";
  const fonts = ["elegant","geometric","friendly","classic","bold"];
  const font = fonts.includes(site.typographyStyle) ? site.typographyStyle : "geometric";
  const heroStyle = ["image-led","color-block","split","typographic"].includes(site.heroStyle) ? site.heroStyle : "split";
  const services = (site.services || []).slice(0, 8).map((item, i) =>
    '<article class="service-card"><span class="service-number">0' + (i + 1) + '</span><h3>' + esc(item.name) + '</h3><p>' + esc(item.description) + '</p></article>'
  ).join("");
  const photos = (site.photos || []).map(photo => '<img src="' + photo.data + '" alt="' + esc(photo.name) + '" loading="lazy">').join("");
  const highlights = (site.highlights || []).slice(0, 4).map(item =>
    '<article class="highlight"><h3>' + esc(item.title) + '</h3><p>' + esc(item.text) + '</p></article>'
  ).join("");
  const socialLabels = { youtube:"YouTube",instagram:"Instagram",facebook:"Facebook",whatsapp:"WhatsApp",linkedin:"LinkedIn",twitter:"X",tiktok:"TikTok",pinterest:"Pinterest",googleBusiness:"Google Business" };
  const links = Object.entries(site.socialLinks || {}).filter(([key,value]) => key !== "youtubeVideos" && value).map(([key,value]) =>
    '<a href="' + esc(value) + '" target="_blank" rel="noopener noreferrer">' + socialLabels[key] + '</a>'
  ).join("");
  const videoLinks = (site.socialLinks?.youtubeVideos || []).map((url,i) =>
    '<a class="video-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Watch video ' + (i + 1) + ' ↗</a>'
  ).join("");
  const order = Array.isArray(site.sectionOrder) ? site.sectionOrder : ["about","highlights","services","gallery","contact"];
  const sections = {
    about: '<section class="section about"><div class="section-kicker">OUR STORY</div><h2>' + esc(site.aboutTitle || "About " + site.businessName) + '</h2><p class="section-copy">' + esc(site.aboutText || "") + '</p></section>',
    highlights: highlights ? '<section class="section highlights"><div class="highlight-grid">' + highlights + '</div></section>' : "",
    services: '<section class="section services"><div class="section-kicker">WHAT WE DO</div><h2>Our services</h2><div class="service-grid">' + services + '</div></section>',
    gallery: photos ? '<section class="section gallery-section"><div class="section-kicker">A CLOSER LOOK</div><h2>Gallery</h2><div class="gallery">' + photos + '</div>' + videoLinks + '</section>' : (videoLinks ? '<section class="section gallery-section"><h2>Videos</h2>' + videoLinks + '</section>' : ""),
    testimonials: Array.isArray(site.testimonials) && site.testimonials.length ? '<section class="section testimonials"><h2>From our customers</h2><div class="testimonial-grid">' + site.testimonials.slice(0,3).map(t => '<blockquote>“' + esc(t.quote || "") + '”<cite>' + esc(t.name || "") + '</cite></blockquote>').join("") + '</div></section>' : "",
    contact: '<section id="contact" class="section contact"><div><div class="section-kicker">LET’S CONNECT</div><h2>' + esc(site.ctaText || "Talk to our team") + '</h2><p>' + esc(site.contactText || "We would be happy to hear from you.") + '</p></div><div class="contact-details">' + (site.phone ? '<p><b>Phone</b><br>' + esc(site.phone) + '</p>' : '') + (site.email ? '<p><b>Email</b><br>' + esc(site.email) + '</p>' : '') + (site.location ? '<p><b>Location</b><br>' + esc(site.location) + '</p>' : '') + '</div></section>'
  };
  const orderedSections = order.filter(key => sections[key]).map(key => sections[key]).join("");
  const heroContent = '<div class="hero-copy"><div class="eyebrow">' + esc(site.category || "") + '</div><h1>' + esc(site.heroTitle || site.tagline || site.businessName) + '</h1><p>' + esc(site.heroText || site.tagline || "") + '</p><a class="cta" href="#contact">' + esc(site.ctaText || "Get in touch") + ' <span>↗</span></a></div>';
  const heroImage = photos ? '<div class="hero-image">' + (site.photos.slice(0,1).map(p => '<img src="' + p.data + '" alt="' + esc(site.businessName) + '">').join("")) + '</div>' : '<div class="hero-art" aria-hidden="true"><span>' + esc((site.businessName || " ").slice(0,1)) + '</span></div>';
  const hero = '<header class="hero hero-' + heroStyle + '">' + (heroStyle === "image-led" ? heroImage + heroContent : heroStyle === "typographic" ? heroContent + '<div class="hero-mark">' + esc(site.businessName) + '</div>' : layout === "centered" ? heroContent + (photos ? heroImage : "") : heroContent + heroImage) + '</header>';
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(site.seoTitle || site.businessName)}</title><meta name="description" content="${esc(site.seoDescription || "")}"><meta name="theme-color" content="${palette.primary}"><style>
  :root{--primary:${palette.primary};--secondary:${palette.secondary};--accent:${palette.accent};--bg:${palette.background};--ink:${palette.text};--radius:${design==="luxury"?"2px":design==="playful"?"24px":"14px"}}
  *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font-family:${font==="classic"?"Georgia,serif":font==="friendly"?"'Trebuchet MS',sans-serif":font==="elegant"?"'Palatino Linotype',Georgia,serif":font==="bold"?"'Arial Black',Arial,sans-serif":"Inter,Arial,sans-serif"};line-height:1.65}
  a{color:inherit}.hero{min-height:480px;padding:clamp(42px,7vw,100px) max(7%,calc((100% - 1180px)/2));display:flex;align-items:center;gap:5%;overflow:hidden;position:relative;background:var(--primary);color:white}.hero-copy{max-width:650px;position:relative;z-index:1}.eyebrow,.section-kicker{text-transform:uppercase;letter-spacing:.18em;font-size:11px;font-weight:800;opacity:.8}.hero h1{font-size:clamp(38px,6vw,76px);line-height:1.02;letter-spacing:-.045em;margin:18px 0}.hero p{font-size:clamp(16px,2vw,20px);max-width:570px;opacity:.9}.cta{display:inline-flex;gap:18px;align-items:center;background:var(--accent);color:#fff;text-decoration:none;padding:14px 22px;border-radius:var(--radius);font-weight:800;margin-top:18px}.hero-image{width:42%;height:330px;flex-shrink:0;border-radius:var(--radius);overflow:hidden;transform:rotate(1deg)}.hero-image img{width:100%;height:100%;object-fit:cover}.hero-art{width:34%;height:280px;border:1px solid #ffffff55;display:grid;place-items:center;font-size:160px;font-weight:900;opacity:.5}.hero-centered{justify-content:center;text-align:center}.hero-centered .hero-copy{margin:auto}.hero-centered .hero-image{width:min(760px,100%);height:260px;margin-top:28px}.hero-immersive{min-height:590px}.hero-immersive .hero-image{position:absolute;inset:0;width:100%;height:100%;opacity:.22;transform:none;border-radius:0}.hero-immersive .hero-copy{max-width:760px}.hero-color-block{background:var(--secondary);color:var(--primary)}.hero-color-block .cta{color:white}.hero-typographic{min-height:520px;align-items:flex-end}.hero-mark{font-size:clamp(50px,10vw,140px);font-weight:900;line-height:.9;opacity:.13;position:absolute;right:4%;bottom:8%;max-width:55%;overflow-wrap:anywhere}
  .section{max-width:1180px;margin:auto;padding:clamp(44px,7vw,86px) 26px}.section h2{font-size:clamp(28px,4vw,46px);line-height:1.1;letter-spacing:-.035em;margin:10px 0 22px;color:var(--primary)}.section-copy{max-width:800px;font-size:18px}.service-grid,.highlight-grid,.testimonial-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.service-card,.highlight{padding:24px;background:var(--secondary);border-radius:var(--radius);border-top:3px solid var(--accent)}.service-number{font-size:12px;color:var(--accent);font-weight:900}.service-card h3,.highlight h3{margin:10px 0 6px;color:var(--primary)}.service-card p,.highlight p{margin:0}.highlights{max-width:none;background:var(--secondary)}.highlights .highlight-grid{max-width:1128px;margin:auto}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}.gallery img{width:100%;height:250px;object-fit:cover;border-radius:var(--radius)}.video-link{display:inline-block;margin:16px 12px 0 0;color:var(--primary);font-weight:700}.testimonials{background:var(--secondary);max-width:none}.testimonial-grid{max-width:1128px;margin:auto}.testimonial-grid blockquote{margin:0;padding:24px;background:var(--bg);border-radius:var(--radius)}.testimonial-grid cite{display:block;margin-top:14px;font-style:normal;font-weight:800}.contact{max-width:none;background:var(--primary);color:white;display:flex;justify-content:space-between;gap:30px;flex-wrap:wrap}.contact h2{color:white}.contact-details{min-width:230px}.contact-details p{margin:8px 0}.social{border-top:1px solid var(--secondary);padding-top:24px;padding-bottom:24px}.social a{display:inline-block;margin:8px 16px 8px 0;color:var(--primary);font-weight:700;text-decoration:none}.footer{padding:28px 7%;background:#101827;color:white;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;font-size:13px}
  .design-luxury .section{padding-top:100px;padding-bottom:100px}.design-luxury .service-card{background:transparent;border:1px solid var(--accent)}.design-bold .service-card{border-radius:0;box-shadow:8px 8px 0 var(--accent)}.design-playful .service-card,.design-playful .highlight{transform:rotate(-.5deg)}.design-nature .hero{background:linear-gradient(120deg,var(--primary),#315f4b)}.design-corporate .section{max-width:1080px}.design-editorial .hero h1{font-family:Georgia,serif;font-weight:500}.design-minimal .hero{min-height:400px}.design-modern .service-card{box-shadow:0 10px 30px #17203312}
  @media(max-width:760px){.hero{min-height:0;display:block;padding:55px 24px}.hero-image,.hero-art{width:100%;height:220px;margin-top:28px}.hero-immersive{min-height:480px;display:flex}.hero-immersive .hero-image{position:absolute;height:100%;margin:0}.hero h1{font-size:42px}.contact{display:block}.hero-mark{font-size:70px}}
  </style></head><body class="design-${design} layout-${layout}"><nav style="padding:16px 7%;display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:1px solid #ddd"><strong>${esc(site.businessName)}</strong><a href="#contact" style="font-weight:700;text-decoration:none">${esc(site.ctaText || "Contact")}</a></nav>${hero}${orderedSections}<section class="section social"><div class="section-kicker">FOLLOW ALONG</div>${links}</section><footer class="footer"><strong>${esc(site.businessName)}</strong><span>${esc(site.location || "")}</span><span>${esc(site.phone || "")}</span></footer></body></html>`;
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
    if (!$("paymentConfirmed").checked) throw new Error("Please confirm that the client approved the website and paid ₹698 (₹399 setup + ₹299 first month) before publishing.");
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
    await savePublishedRentalClient(currentWebsite, result);
    showMessage("publishMessage", "Website published and client rental record saved. Next monthly rent: ₹299.");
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
