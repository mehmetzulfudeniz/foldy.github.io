/* Manual AdSense integration. No ads, scripts or document access on work surfaces. */
(() => {
  "use strict";
  const cfg=window.FOLDY_ADS_CONFIG;
  const homePaths=new Set(["/","/index.html","/en/","/en/index.html"]);
  if(location.protocol!=="https:" || location.hostname!=="foldy.lumivexsoft.com" || !homePaths.has(location.pathname) || location.search || location.hash ||
     cfg?.enabled!==true || cfg?.certifiedCmpConfigured!==true || !/^ca-pub-\d{16}$/.test(cfg.publisherId) || !/^\d{10}$/.test(cfg.homeSlotId)) return;
  const box=document.getElementById("foldy-ad"), control=document.getElementById("foldy-ad-control"), status=document.getElementById("foldy-ad-status"), target=document.getElementById("foldy-ad-target");
  if(!box||!control||!status||!target || typeof window.__tcfapi!=="function")return;
  const en=document.documentElement.lang==="en", t=(tr,english)=>en?english:tr;
  const key="foldy-ads-opt-in-v1";
  let allowed=false, cmpAllowed=false, requested=false;
  try{allowed=localStorage.getItem(key)==="yes"}catch{}
  box.hidden=false;
  const update=()=>{control.textContent=allowed?t("Reklam iznini geri al","Withdraw ad permission"):t("Reklamları kabul et","Allow advertisements");control.setAttribute("aria-pressed",String(allowed));};
  function removeAndReload(){
    target.replaceChildren();
    status.textContent=t("Tercihiniz değiştirildi.","Preference updated.");
    location.reload();
  }
  function show(){
    if(!allowed||!cmpAllowed||requested||document.visibilityState==="hidden")return;
    // Wait until the normal-flow slot has an actual layout width.
    if(target.getBoundingClientRect().width<180)return;
    requested=true;
    const ad=document.createElement("ins");
    ad.className="adsbygoogle foldy-ad-ins";
    ad.dataset.adClient=cfg.publisherId;ad.dataset.adSlot=cfg.homeSlotId;
    ad.dataset.adFormat="auto";ad.dataset.fullWidthResponsive="true";
    target.append(ad);
    status.textContent="";
    const script=document.createElement("script");
    script.async=true;script.crossOrigin="anonymous";script.referrerPolicy="no-referrer";
    script.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(cfg.publisherId);
    script.onload=()=>{if(!allowed||!cmpAllowed)return;try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch{status.textContent=t("Reklam kullanılamıyor.","Advertisement unavailable.")}};
    script.onerror=()=>{target.replaceChildren();status.textContent=t("Reklam kullanılamıyor.","Advertisement unavailable.")};
    document.head.append(script);
  }
  control.addEventListener("click",()=>{
    const next=!allowed;
    try{localStorage.setItem(key,next?"yes":"no")}catch{if(next)return; allowed=false;update();target.replaceChildren();status.textContent=t("Reklam izni kaydedilemedi. Tarayıcı site verilerinden bu izni silin.","Could not save the change. Clear this permission in your browser site data.");return;}
    allowed=next;update();
    if(!allowed&&requested){removeAndReload();return}
    if(!allowed)return;
    if(!cmpAllowed){status.textContent=t("Reklam için gizlilik tercihlerinizi onaylayın.","Confirm your privacy preferences for ads.");return}
    show();
  });
  update();
  // The certified CMP must already be installed using its own supported integration.
  // Treat unknown or loading consent as denied; require an affirmative local opt-in everywhere.
  try{window.__tcfapi("addEventListener",2,(data,ok)=>{
    if(!ok||!data||data.cmpStatus!=="loaded"||!["tcloaded","useractioncomplete"].includes(data.eventStatus))return;
    const next=data.gdprApplies===false || (data.gdprApplies===true && !!data.tcString && data.purpose?.consents?.[1]===true && data.vendor?.consents?.[755]===true);
    const prev=cmpAllowed;cmpAllowed=next;
    if(prev&&!next&&requested){removeAndReload();return}
    if(allowed&&cmpAllowed)show();
  })}catch{box.hidden=true;return}
  document.addEventListener("visibilitychange",show);
  window.addEventListener("resize",show,{passive:true});
  window.addEventListener("storage",e=>{if((e.key===key||e.key===null)&&e.newValue!=="yes"){allowed=false;update();if(requested)removeAndReload()}});
})();
