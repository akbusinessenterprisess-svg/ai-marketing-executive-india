import { auth, db } from "./firebase.js";
import {
  ref, push, set, remove, onValue
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"]/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
}[char]));
let activeWorkspace = null;
let leads = {};
let drafts = {};
let stopLeads = null;
let stopDrafts = null;

function dataStatus(message, isError = false) {
  $("dataStatus").textContent = message;
  $("dataStatus").className = isError ? "note error" : "note";
}

function render() {
  const leadEntries = Object.entries(leads);
  const draftEntries = Object.entries(drafts);
  $("count").textContent = leadEntries.length;
  $("draftCount").textContent = draftEntries.length;
  $("optCount").textContent = leadEntries.filter(([, lead]) => lead.permission === "opt-in").length;
  const query = $("search").value.trim().toLowerCase();
  const filtered = leadEntries.filter(([, lead]) =>
    [lead.business, lead.contact, lead.city].some(value => String(value || "").toLowerCase().includes(query))
  );
  $("rows").innerHTML = filtered.length ? filtered.map(([key, lead]) =>
    '<tr><td>' + esc(lead.business) + '</td><td>' + esc(lead.contact || "—") +
    '</td><td>' + esc(lead.city || "—") + '</td><td><span class="pill ' +
    (lead.permission === "opt-in" ? "good" : lead.permission === "do-not-contact" ? "bad" : "") +
    '">' + (lead.permission === "opt-in" ? "Opted in" :
      lead.permission === "do-not-contact" ? "Do not contact" : "Unknown") +
    '</span></td><td><button class="remove" data-key="' + esc(key) + '">×</button></td></tr>'
  ).join("") : '<tr><td colspan="5">' + (activeWorkspace ? "No leads saved in this workspace yet." : "Choose a workspace to view leads.") + '</td></tr>';
  $("add").disabled = !activeWorkspace;
  $("save").disabled = !activeWorkspace;
}

function stopWorkspaceListeners() {
  if (stopLeads) stopLeads();
  if (stopDrafts) stopDrafts();
  stopLeads = stopDrafts = null;
}

function connectWorkspace(workspace) {
  stopWorkspaceListeners();
  activeWorkspace = workspace;
  leads = {};
  drafts = {};
  render();
  if (!workspace) {
    dataStatus("Sign in and choose a business workspace to sync leads and campaign drafts.");
    return;
  }
  dataStatus("Connecting to " + workspace.name + "…");
  const leadsRef = ref(db, `workspaces/${workspace.businessId}/leads`);
  const campaignsRef = ref(db, `workspaces/${workspace.businessId}/campaigns`);
  stopLeads = onValue(leadsRef, snapshot => {
    leads = snapshot.exists() ? snapshot.val() : {};
    render();
    dataStatus("Leads are syncing with " + workspace.name + ".");
  }, error => dataStatus("Lead sync failed: " + error.message + " Publish the updated Firebase rules first.", true));
  stopDrafts = onValue(campaignsRef, snapshot => {
    drafts = snapshot.exists() ? snapshot.val() : {};
    render();
  }, error => dataStatus("Campaign sync failed: " + error.message + " Publish the updated Firebase rules first.", true));
}

window.addEventListener("ame-workspace-change", event => connectWorkspace(event.detail));
onAuthStateChanged(auth, user => {
  if (!user) connectWorkspace(null);
});

$("add").onclick = () => {
  if (!activeWorkspace) return dataStatus("Sign in and select a business workspace before adding leads.", true);
  $("modal").showModal();
};
$("cancel").onclick = () => $("modal").close();
$("leadForm").onsubmit = async event => {
  event.preventDefault();
  if (!activeWorkspace) return;
  const values = Object.fromEntries(new FormData(event.target));
  const leadRef = push(ref(db, `workspaces/${activeWorkspace.businessId}/leads`));
  try {
    await set(leadRef, { ...values, createdAt: Date.now() });
    event.target.reset();
    $("modal").close();
    dataStatus("Lead saved to " + activeWorkspace.name + ".");
  } catch (error) {
    dataStatus("Could not save lead: " + error.message, true);
  }
};
$("rows").onclick = async event => {
  const key = event.target.dataset.key;
  if (!key || !activeWorkspace) return;
  try {
    await remove(ref(db, `workspaces/${activeWorkspace.businessId}/leads/${key}`));
    dataStatus("Lead removed from this workspace.");
  } catch (error) {
    dataStatus("Could not remove lead: " + error.message, true);
  }
};
$("search").oninput = render;
$("generate").onclick = () => {
  const industry = $("industry").value.trim();
  const offer = $("offer").value.trim();
  const language = $("language").value;
  if (!industry || !offer) {
    $("draft").value = "Enter a business type and your offer.";
    return;
  }
  const messages = {
    en: "Hello, I came across your " + industry + " business. We provide " + offer + " to help businesses reach more customers. Would you be open to a short conversation to see whether this could help? Thank you.",
    hi: "नमस्ते, आपके " + industry + " व्यवसाय के बारे में जानकारी मिली। हम " + offer + " सेवा प्रदान करते हैं। क्या आप इस बारे में संक्षिप्त बातचीत करना चाहेंगे? धन्यवाद।",
    mr: "नमस्कार, आपल्या " + industry + " व्यवसायाबद्दल माहिती मिळाली. आम्ही " + offer + " ही सेवा देतो. याबद्दल थोडक्यात बोलायला आपण इच्छुक आहात का? धन्यवाद।"
  };
  $("draft").value = messages[language] ||
    "This language is available in the language selector. AI campaign generation for this language will be enabled when the multilingual AI service is connected. No automatic translation has been substituted.";
};
$("save").onclick = async () => {
  const message = $("draft").value.trim();
  if (!activeWorkspace) return dataStatus("Select a business workspace before saving a campaign.", true);
  if (!message) return dataStatus("Generate or enter a campaign draft first.", true);
  try {
    const campaignRef = push(ref(db, `workspaces/${activeWorkspace.businessId}/campaigns`));
    await set(campaignRef, {
      message, language: $("language").value, createdAt: Date.now()
    });
    dataStatus("Campaign draft saved to " + activeWorkspace.name + ".");
  } catch (error) {
    dataStatus("Could not save campaign: " + error.message, true);
  }
};
$("reply").onclick = () => {
  $("answer").textContent = $("question").value.trim()
    ? "Thanks for contacting us. I understand your question. Could you please share a little more detail so I can guide you accurately? Our team can confirm the exact details shortly."
    : "Please enter a customer message first.";
};
render();


// Welcome introduction: shown whenever a visitor opens the website.
const welcomeScreen = $("welcomeScreen");
$("welcomeExplore").onclick = () => {
  welcomeScreen.hidden = true;
};
$("welcomeDemo").onclick = () => {
  welcomeScreen.hidden = true;
  $("auth-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  $("authName").focus({ preventScroll: true });
};
