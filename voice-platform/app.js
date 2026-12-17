import { auth, db } from "../firebase.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { ref, get, update } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
const $ = id => document.getElementById(id);
let currentUser = null, activeId = null, profile = {};
const fields = ["businessName","industry","language","services","pricing","hours","timezone","bookingRules","faq","greeting","notifyPhone"];
const status = (id,msg,error=false)=>{ $(id).textContent=msg; $(id).className=error?"status error":"status"; };
function setEditor(enabled){ $("assistantForm").hidden=!enabled; $("editorLocked").hidden=enabled; $("runTest").disabled=!enabled; }
function formData(){ return Object.fromEntries(fields.map(k=>[k,$(k).value.trim()])); }
function fill(data={}){ fields.forEach(k=>{ $(k).value=data[k]??(k==="timezone"?"Asia/Kolkata":k==="language"?"auto":""); }); }
async function loadWorkspaces(user){
 const select=$("workspace"); select.innerHTML='<option value="">Choose a business</option>';
 const snap=await get(ref(db,"userBusinesses/"+user.uid));
 if(!snap.exists()){ status("accountStatus","No business workspace found. Create one from the main platform first.",true); setEditor(false); return; }
 for(const id of Object.keys(snap.val())){
  const businessSnap=await get(ref(db,"businesses/"+id));
  if(!businessSnap.exists()) continue;
  const b=businessSnap.val();
  if(b.ownerUid!==user.uid) continue;
  const o=document.createElement("option"); o.value=id; o.textContent=b.name||"Business"; select.appendChild(o);
 }
 if(select.options.length===1){ status("accountStatus","No owner workspace available for this account.",true); setEditor(false); return; }
 select.disabled=false; select.value=select.options[1].value; await loadProfile(select.value);
 select.onchange=()=>loadProfile(select.value);
 status("accountStatus","Choose a workspace. Each client has a separate assistant profile.");
}
async function loadProfile(id){
 activeId=id; setEditor(false); status("saveStatus","Loading business assistant settings…");
 try{
  const snap=await get(ref(db,"workspaces/"+id+"/profile"));
  profile=snap.exists()?snap.val():{};
  fill(profile.voiceAssistant||{});
  if(!profile.businessName) $("businessName").value=profile.businessName||"";
  setEditor(true); status("saveStatus",profile.voiceAssistant?"Saved assistant profile loaded.":"Add the business details and save.");
 }catch(e){ status("saveStatus","Could not load profile: "+e.message,true); }
}
$("signIn").onclick=async()=>{
 try{ await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value); status("accountStatus","Signed in."); }
 catch(e){ status("accountStatus",e.message,true); }
};
$("signOut").onclick=()=>signOut(auth);
onAuthStateChanged(auth,async user=>{
 currentUser=user; $("signedOut").hidden=!!user; $("signedIn").hidden=!user;
 if(!user){ $("workspace").disabled=true; setEditor(false); status("accountStatus","Sign in to load your business workspaces."); return; }
 $("userEmail").value=user.email||""; status("accountStatus","Loading your business workspaces…");
 try{ await loadWorkspaces(user); }catch(e){ status("accountStatus","Workspace access failed: "+e.message,true); }
});
$("assistantForm").onsubmit=async e=>{
 e.preventDefault(); if(!currentUser||!activeId)return;
 const data=formData(); if(!data.businessName||!data.services)return status("saveStatus","Enter the business name and services first.",true);
 $("saveProfile").disabled=true; status("saveStatus","Saving securely to this business workspace…");
 try{
  await update(ref(db,"workspaces/"+activeId+"/profile"),{voiceAssistant:{...data,updatedAt:Date.now(),ownerUid:currentUser.uid}});
  status("saveStatus","Assistant profile saved for this workspace.");
 }catch(err){status("saveStatus","Save failed: "+err.message+" Check that the latest Firebase rules are published.",true);}
 finally{$("saveProfile").disabled=false;}
};
$("resetProfile").onclick=()=>fill(profile.voiceAssistant||{});
$("runTest").onclick=()=>{
 const d=formData(), q=$("callerQuestion").value; let answer="";
 if(q==="services") answer=d.services||"Please add the business services first.";
 if(q==="price") answer=d.pricing||"I don't have confirmed pricing yet. May I take your details so the business owner can provide a quote?";
 if(q==="hours") answer=d.hours||"I don't have the working hours confirmed. I can take a message for the team.";
 if(q==="booking") answer="Certainly. May I have your name, phone number, preferred date and time, and the service you need? The team will confirm availability; I cannot confirm an appointment until the calendar is connected.";
 if(q==="language") answer=d.language==="auto"?"I can detect the caller's language when the live multilingual voice provider is connected.":"The configured primary language is "+d.language+". Live language coverage depends on the selected voice provider.";
 const conv=$("conversation"); conv.innerHTML="";
 const user=document.createElement("div"); user.className="bubble caller"; user.textContent=$("callerQuestion").selectedOptions[0].textContent;
 const bot=document.createElement("div"); bot.className="bubble bot"; bot.textContent=answer;
 conv.append(user,bot);
};
