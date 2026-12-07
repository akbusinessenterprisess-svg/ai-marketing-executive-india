import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCMw9JJHsAf05LXCj3XyTU5IYMNHsw0ktA",
  authDomain: "ai-marketing-executive-india.firebaseapp.com",
  databaseURL: "https://ai-marketing-executive-india-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ai-marketing-executive-india",
  storageBucket: "ai-marketing-executive-india.firebasestorage.app",
  messagingSenderId: "1003845863331",
  appId: "1:1003845863331:web:0e27a515fdeadffc1a3c16"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const googleProvider = new GoogleAuthProvider();
