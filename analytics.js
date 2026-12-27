/* Foldy — consent-first analytics. Only fixed event names and sanitized page context. */
(() => {
  'use strict';
  const cfg = window.FOLDY_ANALYTICS_CONFIG;
  if (!cfg || location.hostname !== cfg.hostname) return;
  const key = 'foldy-privacy-v1';
  const gaConfigured = cfg.trackingEnabled === true && /^G-[A-Z0-9]+$/.test(cfg.measurementId);
  const clarityConfigured = cfg.clarityEnabled === true && /^[a-zA-Z0-9]+$/.test(cfg.clarityProjectId);
  const path = location.pathname;
  const page = ({'/':'home','/index.html':'home','/en/':'home','/en/index.html':'home','/editor.html':'editor','/studio.html':'studio','/converter.html':'converter'})[path];
  if (!page) return;
  const home = page === 'home';
  const en = home ? document.documentElement.lang === 'en' : (()=>{try{return localStorage.getItem('foldy-language') === 'en'}catch{return false}})();
  const tr = (a,b)=>en?b:a;
  const cleanPage = location.origin + (home?(en?'/en/':'/'):'/'+page+'.html');
  const cleanReferrer = (()=>{try {const u=new URL(document.referrer);return /https?:/.test(u.protocol)?u.origin+'/':'';}catch{return ''}})();
  const cleanTitle = 'Foldy | '+({home:'Home',editor:'PDF Editor',studio:'PDF Studio',converter:'Converter'})[page];
  const formats = new Set(['pdf','docx','xlsx','xls','ods','csv','tsv','pptx','txt','rtf','html','jpg','jpeg','png','webp','gif','bmp','tiff','svg','image','avif','tif','json','xml','md','other']);
  const tools = new Set(['view','merge','edit','split','scan','imagepdf','pdfimage','textpdf','extract','ocr','analyze','editor_export','editor_blank','editor_open','google_login']);
  let choice = null, gaStarted = false, clarityStarted = false;
  const read = ()=>{try{const v=JSON.parse(localStorage.getItem(key));return v&&typeof v.ga==='boolean'&&typeof v.clarity==='boolean'?v:null}catch{return null}};
  choice=read();
  function gtag(){window.dataLayer.push(arguments)}
  function analyticsAllowed(){return gaConfigured && choice?.ga === true;}
  function event(name){
    if(!analyticsAllowed() || !gaStarted || !/^foldy_[a-z0-9_]{1,33}$/.test(name))return;
    try {gtag('event',name,{send_to:cfg.measurementId,page_location:cleanPage,page_title:cleanTitle,page_referrer:cleanReferrer});}catch{}
  }
  function loadGA(){
    if(!analyticsAllowed()||gaStarted)return;
    try{
      gaStarted=true;
      window['ga-disable-'+cfg.measurementId]=false;
      window.dataLayer=window.dataLayer||[];
      gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      gtag('js',new Date());
      gtag('config',cfg.measurementId,{send_page_view:false,page_location:cleanPage,page_title:cleanTitle,page_referrer:cleanReferrer,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:cfg.hostname,cookie_expires:7776000,cookie_update:false});
      gtag('event','page_view',{send_to:cfg.measurementId,page_location:cleanPage,page_title:cleanTitle,page_referrer:cleanReferrer});
      const s=document.createElement('script');s.async=true;s.referrerPolicy='no-referrer';s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(cfg.measurementId);document.head.append(s);
    }catch{}
  }
  function loadClarity(){
    if(!home||location.search||location.hash||!clarityConfigured||choice?.clarity!==true||clarityStarted)return;
    try{
      clarityStarted=true;
      // The recorder can only view the marketing homepage, never document tools.
      document.body.setAttribute('data-clarity-mask','True');
      window.clarity=window.clarity||function(){(window.clarity.q=window.clarity.q||[]).push(arguments)};
      window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
      const s=document.createElement('script');s.async=true;s.referrerPolicy='no-referrer';s.src='https://www.clarity.ms/tag/'+encodeURIComponent(cfg.clarityProjectId);document.head.append(s);
    }catch{}
  }
  function eraseCookies(){
    // Delete only analytics first-party cookies, never Foldy drafts/auth/preferences.
    for(const item of document.cookie.split(';')){
      const n=item.trim().split('=')[0];
      if(/^(_ga(?:_[a-zA-Z0-9]+)?|_gid|_gat(?:_[a-zA-Z0-9_]+)?|_clck|_clsk)$/.test(n)){
        document.cookie=n+'=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie=n+'=; Max-Age=0; Path=/; Domain='+cfg.hostname+'; SameSite=Lax';
      }
    }
  }
  function apply(next){
    const wasGA=gaStarted, wasClarity=clarityStarted;
    choice={ga:!!next.ga,clarity:!!next.clarity};
    try{localStorage.setItem(key,JSON.stringify(choice))}catch{}
    if(!choice.ga && wasGA){
      window['ga-disable-'+cfg.measurementId]=true;
      gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    }
    if(!choice.clarity && wasClarity)window.clarity?.('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
    if((wasGA&&!choice.ga)||(wasClarity&&!choice.clarity)){eraseCookies();location.reload();return;}
    loadGA();loadClarity();
  }
  window.FoldyAnalytics=Object.freeze({
    tool(tool,result){if(tools.has(tool)&&['success','error'].includes(result))event('foldy_'+tool+'_'+result)},
    convert(source,target,result){if(['success','error'].includes(result))event('foldy_convert_'+(formats.has(source)?source:'other')+'_'+(formats.has(target)?target:'other')+'_'+result)}
  });
  function ui(){
    if(!document.body)return;
    const e=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;if(cls)a.className=cls;return a};
    const trigger=e('button',tr('Çerez tercihleri','Cookie preferences'),'foldy-privacy-trigger');
    trigger.type='button';trigger.setAttribute('aria-expanded','false');
    const dialog=e('section',undefined,'foldy-privacy-dialog');dialog.hidden=true;dialog.setAttribute('role','region');dialog.setAttribute('aria-label',tr('Gizlilik tercihleri','Privacy preferences'));
    const h=e('h2',tr('Gizlilik ve çerezler','Privacy and cookies'));
    const p=e('p',tr('Foldy’nin temel PDF araçları analiz izni olmadan çalışır. İzin verirseniz ziyaret ve işlem türü istatistikleri toplanır; belge içeriği ve dosya adları gönderilmez.','Foldy’s PDF tools work without analytics permission. If allowed, visits and operation types are measured; document contents and file names are not sent.'));
    const options=e('div',undefined,'foldy-privacy-options');
    const makeOption=(label,available)=>{const l=e('label'),input=e('input');input.type='checkbox';input.disabled=!available;l.append(input,e('span',label+(available?'':tr(' (henüz etkin değil)',' (not enabled yet)'))));options.append(l);return input};
    const ga=makeOption(tr('Google Analytics: ziyaret ve işlem istatistikleri','Google Analytics: visitor and operation statistics'),gaConfigured);
    const cl=makeOption(tr('Microsoft Clarity: yalnızca ana sayfada maskelenmiş kullanım analizi','Microsoft Clarity: masked homepage interaction analysis only'),clarityConfigured);
    const link=e('a',tr('Gizlilik bildirimi','Privacy notice'));link.href='/privacy.html';
    const actions=e('div',undefined,'foldy-privacy-actions');
    const reject=e('button',tr('Tümünü reddet','Reject all'));const accept=e('button',tr('Tümüne izin ver','Accept all'));const save=e('button',tr('Tercihleri kaydet','Save preferences'),'foldy-privacy-save');
    for(const b of [reject,accept,save])b.type='button';
    actions.append(reject,accept,save);dialog.append(h,p,options,link,actions);document.body.append(trigger,dialog);
    const show=()=>{ga.checked=!!choice?.ga&&gaConfigured;cl.checked=!!choice?.clarity&&clarityConfigured;dialog.hidden=false;trigger.setAttribute('aria-expanded','true');ga.disabled?reject.focus():ga.focus()};
    const close=()=>{dialog.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus()};
    const select=(ga,clarity)=>{close();apply({ga,clarity})};
    trigger.onclick=()=>dialog.hidden?show():close();
    reject.onclick=()=>select(false,false);accept.onclick=()=>select(gaConfigured,clarityConfigured);save.onclick=()=>select(ga.checked,cl.checked);
    dialog.addEventListener('keydown',ev=>{if(ev.key==='Escape')close()});
    window.addEventListener('storage',ev=>{if(ev.key===key){const next=read();if(next)apply(next)}});
    // Show the banner automatically only when at least one optional tracker is available.
    if(!choice&&(gaConfigured||clarityConfigured))show();
    loadGA();loadClarity();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui,{once:true});else ui();
})();
