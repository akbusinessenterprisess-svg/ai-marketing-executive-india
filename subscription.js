const form=document.getElementById("subscriptionForm");
const planField=document.getElementById("selectedPlan");
const planLabel=document.getElementById("selectedPlanLabel");
const requestType=document.getElementById("requestType");
const status=document.getElementById("formStatus");
function selectPlan(name,price,type="Subscription enquiry"){
  planField.value=name+" ("+price+")";
  planLabel.textContent=planField.value;
  requestType.value=type;
  document.getElementById("enquiry").scrollIntoView({behavior:"smooth",block:"start"});
}
document.querySelectorAll(".choose-plan").forEach(button=>{
  button.addEventListener("click",()=>{
    const type=button.dataset.plan==="Enterprise"?"Enterprise quotation":"Subscription enquiry";
    selectPlan(button.dataset.plan,button.dataset.price,type);
  });
});
document.querySelectorAll("[data-demo-link]").forEach(link=>{
  link.addEventListener("click",()=>{
    if(!planField.value){
      planField.value="Plan guidance requested";
      planLabel.textContent=planField.value;
    }
    requestType.value="2-day free demo";
  });
});
requestType.addEventListener("change",()=>{
  if(requestType.value==="2-day free demo" && !planField.value){
    planField.value="Plan guidance requested";
    planLabel.textContent=planField.value;
  }
});
form.addEventListener("submit",event=>{
  event.preventDefault();
  if(!planField.value){
    status.textContent="Please select a subscription plan above, or request the 2-day demo.";
    document.getElementById("plans").scrollIntoView({behavior:"smooth"});
    return;
  }
  status.textContent="Your details are valid. Enquiry delivery is not connected yet; please contact the website owner to complete setup.";
});
