import { auth, db, app } from "../firebase.js";
import { get, ref } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";

const root=document.getElementById("publicSite");
const params=new URLSearchParams(location.search);
const slug=params.get("slug");
const preview=params.get("preview")==="1";
const esc=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const color=(v,fallback)=>/^#[0-9a-fA-F]{6}$/.test(v||"")?v:fallback;
const functions=getFunctions(app);

function render(d,isPreview=false){
  document.title=d.seoTitle||((d.businessName||"Business")+" | Website");
  document.getElementById("siteName").textContent=d.businessName||"";
  const services=Array.isArray(d.services)?d.services:[];
  const serviceHtml=services.map(item=>{
    const name=typeof item==="string"?item:item?.name||"";
    const description=typeof item==="string"?"":item?.description||"";
    return '<article class="service"><strong>'+esc(name)+'</strong>'+(description?'<p>'+esc(description)+'</p>':"")+'</article>';
  }).join("");
  const links=[];
  if(d.phone)links.push('<a href="tel:'+esc(d.phone)+'">Call '+esc(d.phone)+'</a>');
  if(d.whatsapp)links.push('<a target="_blank" rel="noopener" href="https://wa.me/'+esc(d.whatsapp.replace(/\\D/g,""))+'">WhatsApp</a>');
  if(d.contactEmail)links.push('<a href="mailto:'+esc(d.contactEmail)+'">Email us</a>');
  const primary=color(d.primaryColor,"#172554");
  const secondary=color(d.secondaryColor,"#e0e7ff");
  root.innerHTML=(isPreview?'<div class="draft">Preview mode — not public yet.</div>':"")+
    (d.coverUrl?'<img class="cover" src="'+esc(d.coverUrl)+'" alt="">':"")+
    '<section class="hero" style="background:'+primary+';color:#fff">'+(d.logoUrl?'<img class="logo" src="'+esc(d.logoUrl)+'" alt="Business logo">':"")+
    '<h1>'+esc(d.heroTitle||d.businessName)+'</h1><p>'+esc(d.heroText||d.tagline)+'</p>'+
    '<a href="#contact" style="display:inline-block;background:'+secondary+';color:#172033;padding:10px 16px;border-radius:7px;text-decoration:none;font-weight:bold">'+esc(d.ctaText||"Contact us")+'</a></section>'+
    '<section class="content"><h2>'+esc(d.aboutTitle||"About us")+'</h2><p>'+esc(d.aboutText||d.about).replace(/\\n/g,"<br>")+'</p>'+
    (services.length?'<h2>Products & services</h2><div class="services">'+serviceHtml+'</div>':"")+
    '<section id="contact"><h2>Contact</h2><div class="contact">'+esc(d.contactText||"")+'<p>'+esc(d.address)+'</p><div>'+links.join(" ")+'</div></div></section></section>';
}

async function waitForUser(){
  return new Promise(resolve=>{
    const stop=onAuthStateChanged(auth,user=>{stop();resolve(user)});
  });
}

if(!slug){
  root.textContent="No website address was provided.";
}else{
  try{
    let site;
    if(preview){
      const user=await waitForUser();
      if(!user)throw new Error("Sign in to preview your draft.");
      const snap=await get(ref(db,"websiteSites/"+slug));
      if(!snap.exists()||snap.val().ownerUid!==user.uid)throw new Error("This private preview is not available to this account.");
      site=snap.val();
    }else{
      const getPublishedWebsite=httpsCallable(functions,"getPublishedWebsite");
      const result=await getPublishedWebsite({slug});
      site=result.data.website;
    }
    render(site,preview&&!site.published);
  }catch(error){
    root.textContent=error.message||"This website is not available.";
    root.className="error";
  }
}
