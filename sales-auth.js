import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { auth } from "./firebase.js";

const accountStatus = document.getElementById("accountStatus");
const signOutButton = document.getElementById("homeSignOut");

onAuthStateChanged(auth, (user) => {
  if (!accountStatus || !signOutButton) return;
  if (user) {
    accountStatus.textContent = user.email || "Signed in";
    signOutButton.hidden = false;
    signOutButton.disabled = false;
    signOutButton.textContent = "Sign out";
  } else {
    accountStatus.textContent = "Not signed in";
    signOutButton.hidden = true;
  }
});

signOutButton?.addEventListener("click", async () => {
  signOutButton.disabled = true;
  signOutButton.textContent = "Signing out…";
  try {
    await signOut(auth);
    accountStatus.textContent = "Signed out";
  } catch (error) {
    accountStatus.textContent = "Sign-out failed. Please try again.";
    signOutButton.disabled = false;
    signOutButton.textContent = "Sign out";
    console.error("Firebase sign-out failed:", error);
  }
});
