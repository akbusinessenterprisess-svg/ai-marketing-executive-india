import { app } from "../firebase.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const id=params.get("id")||"";
const token=params.get("token")||"";
const functions=getFunctions(app);
const getDemo=httpsCallable(functions,"getWebsiteClientDemo");
const respondDemo=httpsCallable(functions,"respondWebsiteClientDemo");
let demo=null;

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const color=(value,fallback)=>/^#[0-9a-fA-F]{6}$/.test(value||"")?value:fallback;

function render(site){
  const primary=color(site.primaryColor,"#172554");
  const secondary=color(site.secondaryColor,"#e0e7ff");
  const services=(site.services||[]).map(item=>'<article class="demo-card"><h3>'+esc(item.name)+'</h3><p>'+esc(item.description)+'</p></article>').join("");
  $("demoWebsite").innerHTML=
    '<section class="hero-demo" style="background:'+primary+'"><strong>'+esc(site.businessName)+'</strong><h1>'+esc(site.heroTitle||site.tagline)+'</h1><p>'+esc(site.heroText||site.tagline)+'</p><a href="#demoContact" style="display:inline-block;background:'+secondary+';color:#172033;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:bold">'+esc(site.ctaText||"Contact us")+'</a></section>'+
    '<section class="demo-content"><h2>'+esc(site.aboutTitle||"About us")+'</h2><p>'+esc(site.aboutText)+'</p><h2>Products & services</h2><div class="demo-cards">'+services+'</div></section>'+
    '<section id="demoContact" class="demo-content"><h2>Contact</h2><p>'+esc(site.contactText)+'</p><p>'+esc(site.phone)+'</p><p>'+esc(site.email)+'</p><p>'+esc(site.location)+'</p></section>';
  $("demoWebsite").hidden=false;
}

function setFinalized(status,feedback){
  const message=status==="approved"?"You approved this website demo. The business owner will contact you about payment and publishing.":"Your change request has been recorded.";
  $("reviewStatus").textContent=message;
  if(feedback)$("feedback").value=feedback;
  $("approveDemo").disabled=true;
  $("requestChanges").disabled=true;
}

async function load(){
  if(!id||!token)throw new Error("This demo link is incomplete.");
  const result=await getDemo({id,token});
  demo=result.data;
  render(demo.website);
  $("demoLoading").hidden=true;
  $("reviewPanel").hidden=false;
  if(demo.status==="approved"||demo.status==="changes_requested"||demo.status==="converted"){
    setFinalized(demo.status,demo.feedback);
    if(demo.status==="converted")$("reviewStatus").textContent="This demo has been accepted and moved to the customer website account.";
  }else{
    $("reviewStatus").textContent="Please review the website and approve it or request changes.";
  }
}

async function respond(action){
  $("approveDemo").disabled=true;
  $("requestChanges").disabled=true;
  $("reviewMessage").textContent="Sending your response…";
  try{
    const result=await respondDemo({id,token,action,feedback:$("feedback").value.trim()});
    setFinalized(result.data.status,$("feedback").value.trim());
    $("reviewMessage").textContent="Your response has been sent.";
  }catch(error){
    $("reviewMessage").textContent=error.message||"Could not send your response.";
    $("reviewMessage").className="error";
    $("approveDemo").disabled=false;
    $("requestChanges").disabled=false;
  }
}
$("approveDemo").addEventListener("click",()=>respond("approved"));
$("requestChanges").addEventListener("click",()=>respond("changes_requested"));
load().catch(error=>{
  $("demoLoading").hidden=true;
  $("demoError").hidden=false;
  $("demoError").textContent=error.message||"This demo is unavailable.";
});
