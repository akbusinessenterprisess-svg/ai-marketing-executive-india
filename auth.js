import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signOut, updateProfile, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  ref, get, push, set, update
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { auth, db, googleProvider } from "./firebase.js";

const $ = (id) => document.getElementById(id);
const status = (message, isError = false) => {
  $("authStatus").textContent = message;
  $("authStatus").className = isError ? "auth-status error" : "auth-status";
};

$("signUp").addEventListener("click", async () => {
  const name = $("authName").value.trim();
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  if (!name || !email || password.length < 6) {
    status("Enter your name, a valid email and a password of at least 6 characters.", true);
    return;
  }
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
    status("Account created. You are signed in.");
  } catch (error) { status(error.message, true); }
});

$("signIn").addEventListener("click", async () => {
  try {
    await signInWithEmailAndPassword(auth, $("authEmail").value.trim(), $("authPassword").value);
    status("Signed in successfully.");
  } catch (error) { status(error.message, true); }
});

$("googleSignIn").addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, googleProvider);
    status("Google sign-in successful.");
  } catch (error) { status(error.message, true); }
});

$("signOut").addEventListener("click", async () => {
  try { await signOut(auth); status("Signed out."); }
  catch (error) { status(error.message, true); }
});

$("workspaceForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const user = auth.currentUser;
  const name = $("workspaceName").value.trim();
  if (!user || !name) return;
  $("createWorkspace").disabled = true;
  status("Creating your private business workspace…");
  try {
    const businessId = push(ref(db, "businesses")).key;
    const createdAt = Date.now();
    // Create the owner record first: subsequent rules verify this existing membership.
    await set(ref(db, `businesses/${businessId}`), {
      name, ownerUid: user.uid, createdAt, status: "active"
    });
    await set(ref(db, `businessMembers/${businessId}/${user.uid}`), {
      role: "owner", status: "active", createdAt
    });
    await update(ref(db), {
      [`userBusinesses/${user.uid}/${businessId}`]: true,
      [`workspaces/${businessId}/profile`]: {
        businessName: name, createdAt
      }
    });
    $("workspaceName").value = "";
    status("Workspace created: " + name);
    await loadWorkspaces(user);
  } catch (error) {
    status("Workspace setup could not finish: " + error.message + " If the database rules are not updated yet, deploy the rules file first.", true);
  } finally { $("createWorkspace").disabled = false; }
});

function activateWorkspace(id, name) {
  window.dispatchEvent(new CustomEvent("ame-workspace-change", {
    detail: id ? { businessId: id, name } : null
  }));
}

async function loadWorkspaces(user) {
  const list = $("workspaceList");
  const select = $("workspaceSelect");
  list.innerHTML = "";
  select.innerHTML = '<option value="">Choose a workspace</option>';
  try {
    const memberships = await get(ref(db, `userBusinesses/${user.uid}`));
    const ids = memberships.exists() ? Object.keys(memberships.val()) : [];
    for (const id of ids) {
      const business = await get(ref(db, `businesses/${id}`));
      if (!business.exists() || business.val().ownerUid !== user.uid) continue;
      const name = business.val().name || "Business workspace";
      const item = document.createElement("div");
      item.className = "workspace-item";
      item.textContent = name;
      list.appendChild(item);
      const option = document.createElement("option");
      option.value = id;
      option.textContent = name;
      select.appendChild(option);
    }
    select.disabled = select.options.length <= 1;
    if (select.options.length <= 1) {
      list.textContent = "No workspace created yet.";
      activateWorkspace(null);
      return;
    }
    select.onchange = () => {
      const option = select.options[select.selectedIndex];
      activateWorkspace(select.value, option ? option.textContent : "");
    };
    const activeId = [...select.options].some(option => option.value === select.value && option.value)
      ? select.value : select.options[1].value;
    select.value = activeId;
    const activeOption = select.options[select.selectedIndex];
    activateWorkspace(activeId, activeOption.textContent);
  } catch (error) {
    list.textContent = "Workspace list unavailable: " + error.message;
    activateWorkspace(null);
  }
}

onAuthStateChanged(auth, async (user) => {
  $("signedOutPanel").hidden = !!user;
  $("signedInPanel").hidden = !user;
  if (!user) {
    $("userLabel").textContent = "";
    $("workspaceList").textContent = "Sign in to view your workspaces.";
    $("workspaceSelect").innerHTML = '<option value="">Sign in first</option>';
    $("workspaceSelect").disabled = true;
    activateWorkspace(null);
    return;
  }
  $("userLabel").textContent = user.displayName || user.email || "Signed-in user";
  status("Signed in. Create your first business workspace below.");
  await loadWorkspaces(user);
});
