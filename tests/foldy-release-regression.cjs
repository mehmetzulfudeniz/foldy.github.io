// Node-only tests. All advertiser IDs/endpoints are simulated; no network calls.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const scope={};vm.runInNewContext(read("office-editor.js"),scope);const O=scope.FoldyOffice;
const s=O.makeSheet(11,3);s.cells={A1:"Şubat",B1:"1.250,50",A2:"Mart",B2:"49,50",B3:"=SUM(B1:B2)",B4:"=B1+B2",B5:"=COUNT(B1:B2)",B6:"=AVERAGE(B1:B2)",B7:"=TOPLA(B1:B2)",C1:"0007",C2:"0,455",C3:"1,125",C4:"1.25,50",C5:"1.250",C6:"1.000.000,25",C7:"-1.250,50",C8:"+1.250,50",C9:"  1.250,50  ",C10:"999.999.999.999.999.999,50",C11:"1,234.50"};
let count=0;const eq=(a,b,n)=>{assert.equal(JSON.stringify(a),JSON.stringify(b),n);count++};
const e=O.formulaEngine(s);for(const [k,v] of Object.entries({B1:1250.5,B2:49.5,B3:1300,B4:1300,B5:2,B6:650,B7:1300,C1:"0007",C2:.455,C3:1.125,C4:"1.25,50",C5:1.25,C6:1000000.25,C7:-1250.5,C8:1250.5,C9:1250.5,C10:"999.999.999.999.999.999,50",C11:"1,234.50"}))eq(e.get(k),v,k);
const cf={sourceId:"t",range:"A1:B2",header:false},data=O.chartData(cf,[{type:"table",id:"t",sheet:s}]);eq(data.labels,["Şubat","Mart"],"chart labels");eq(data.series[0].values,[1250.5,49.5],"chart values");eq(O.display(e.get("B3"),{format:"number",decimals:2},"tr"),"1.300,00","format");
const copy=O.normalize(JSON.parse(JSON.stringify(s)));eq(O.formulaEngine(copy).get("B3"),1300,"round trip");copy.cells.B1="2.000,50";eq(O.formulaEngine(copy).get("B3"),2050,"recalculation");eq(O.chartData(cf,[{type:"table",id:"t",sheet:copy}]).series[0].values,[2000.5,49.5],"chart refresh");eq(O.formulaEngine(s).get("B3"),1300,"original");
for(const p of ["index.html","en/index.html"]){eq(read(p).match(/id="foldy-ad"/g)?.length,1,p+" slot count");eq(read(p).includes("foldy-ads.js?v=3"),true,p+" script")}
for(const p of ["editor.html","converter.html","studio.html","admin/index.html","admin/json/index.html","privacy.html"]){eq(read(p).includes("foldy-ads.js"),false,p+" standalone")}
for (const page of ["editor.html","converter.html","studio.html","admin/index.html","admin/json/index.html","privacy.html"])
  eq(/foldy-ads|adsbygoogle|googlesyndication|consent\.cookiebot/i.test(read(page)),false,page+" ad and CMP isolation");
const code=read("foldy-ads.js");
function fixture({cfg={},path="/",host="foldy.lumivexsoft.com",query="",hash="",pref="",cmp=true,lang="tr",storageFail=false,width=500,visibility="visible"}={}){
 const els={};let listeners={},winListeners={},scripts=[],loads=0,renewals=0,callback,stored=pref;const node=()=>({hidden:true,dataset:{},child:[],attrs:{},events:{},textContent:"",append(x){this.child.push(x)},replaceChildren(){this.child=[]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.events[k]=v},getBoundingClientRect(){return {width}}});
 for(const id of ["foldy-ad","foldy-ad-control","foldy-ad-status","foldy-ad-target","foldy-cmp-control"])els[id]=node();
 const document={documentElement:{lang},visibilityState:visibility,getElementById:id=>els[id],createElement:()=>node(),head:{append(s){scripts.push(s)}},addEventListener(k,v){listeners[k]=v}};
 const location={protocol:"https:",hostname:host,pathname:path,search:query,hash,reload(){loads++}};
 const window={FOLDY_ADS_CONFIG:{enabled:true,adSenseApprovalVerified:true,cookiebotDomainGroupId:"11111111-2222-4333-8444-555555555555",certifiedCmpConfigured:true,publisherId:"ca-pub-1234567890123456",homeSlotId:"1234567890",...cfg},addEventListener(k,v){winListeners[k]=v}};
 if (cmp) {
   window.Cookiebot = {hasResponse:true, consent:{marketing:true}, renew(){renewals++}};
   window.__tcfapi = (cmd,ver,fn) => { eq(cmd,"addEventListener","TCF subscription"); callback=fn; };
 }
 const localStorage={getItem:()=>stored,setItem:(key,v)=>{if(storageFail)throw Error("storage");stored=v}};
 vm.runInNewContext(code,{window,location,document,localStorage});
 const cmpScript = scripts.find(s => s.id === "Cookiebot");
 cmpScript?.onload();
 return {els,cmpScript,location,renewals:()=>renewals,emit:event=>winListeners[event]?.(),
   get scripts(){return scripts.filter(s=>s!==cmpScript)},window,click:()=>els["foldy-ad-control"].events.click?.(),consent:(d,ok=true)=>callback?.(d,ok),loads:()=>loads,stored:()=>stored,storage:e=>winListeners.storage?.(e)}
}
const consent={cmpId:134,gdprApplies:true,cmpStatus:"loaded",eventStatus:"tcloaded",tcString:"mock",purpose:{consents:{1:true}},vendor:{consents:{755:true}}};
for(const opt of [{cfg:{enabled:false}},{cfg:{adSenseApprovalVerified:false}},{cfg:{cookiebotDomainGroupId:""}},{hash:"#private"},{cfg:{certifiedCmpConfigured:false}},{cfg:{publisherId:"ca-app-pub-fake"}},{cfg:{homeSlotId:""}},{path:"/editor.html"},{path:"/studio.html"},{path:"/converter.html"},{path:"/admin/"},{host:"evil.example"},{query:"?x=test"},{cmp:false}]){
 const a=fixture(opt);if(opt.cmp!==false)eq(a.cmpScript,undefined,"no CMP bootstrap");eq(a.els["foldy-ad"].hidden,true,JSON.stringify(opt));eq(a.scripts.length,0,"no external script")
}
let a=fixture();a.consent(consent);eq(a.scripts.length,0,"no explicit permission");a.click();eq(a.scripts.length,1,"one script after consent");a.consent(consent);eq(a.scripts.length,1,"no repeated script");eq(a.scripts[0].src,"https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456","url");a.scripts[0].onload();eq(a.window.adsbygoogle.length,1,"one request");a.click();eq(a.loads(),1,"withdraw reload");eq(a.stored(),"no","withdraw persisted");eq(a.els["foldy-ad-target"].child.length,0,"removed");
a=fixture({pref:"yes",path:"/en/",lang:"en"});a.consent({...consent,purpose:{consents:{1:false}}});eq(a.scripts.length,0,"CMP denied");a.consent({...consent,gdprApplies:undefined});eq(a.scripts.length,0,"CMP unknown");a.consent({...consent,gdprApplies:false});eq(a.scripts.length,1,"global opt in and CMP non EEA");a.consent({...consent,purpose:{consents:{1:false}}});eq(a.loads(),1,"CMP revocation");
a=fixture({storageFail:true});a.consent(consent);a.click();eq(a.scripts.length,0,"consent state cannot save");
a=fixture({pref:"yes",storageFail:true});a.consent(consent);eq(a.scripts.length,1,"stored prior consent");a.click();eq(a.els["foldy-ad-target"].child.length,0,"withdraw field removed on storage failure");eq(a.loads(),0,"avoid reloading stale consent");
a=fixture({pref:"yes"});a.consent(consent);a.storage({key:null,newValue:null});eq(a.loads(),1,"other tab clears");
a=fixture({pref:"yes",width:100});a.consent(consent);eq(a.scripts.length,0,"insufficient layout width");
const conf={window:{}};vm.runInNewContext(read("foldy-ads-config.js"),conf);eq(conf.window.FOLDY_ADS_CONFIG.enabled,false,"production advertising off");
eq(conf.window.FOLDY_ADS_CONFIG.adSenseApprovalVerified,false,"approval pending");
eq(conf.window.FOLDY_ADS_CONFIG.homeSlotId,"","real slot pending");
eq(conf.window.FOLDY_ADS_CONFIG.cookiebotDomainGroupId,"","real CMP domain group pending");
a=fixture({pref:"yes"});
eq(a.cmpScript.src,"https://consent.cookiebot.com/uc.js","official CMP tag");
eq(a.cmpScript.dataset.framework,"TCF","TCF mode");
a.els["foldy-cmp-control"].events.click();
eq(a.renewals(),1,"reopen CMP preferences");
a.consent({...consent,cmpId:300});
eq(a.scripts.length,0,"different CMP");
a.window.Cookiebot.consent.marketing=false;
a.consent({...consent,gdprApplies:false});
eq(a.scripts.length,0,"global marketing denial");
a.window.Cookiebot.consent.marketing=true;
a.window.Cookiebot.hasResponse=false;
a.emit("CookiebotOnConsentReady");
eq(a.scripts.length,0,"no decision");
a.window.Cookiebot.hasResponse=true;
a.emit("CookiebotOnAccept");
eq(a.scripts.length,1,"delayed CMP marketing grant");
a.consent({...consent,eventStatus:"cmpuishown"});
a.scripts[0].onload();
a.emit("resize");
eq(a.window.adsbygoogle,undefined,"wait for editing");
eq(a.loads(),0,"allow changes while dialog open");
a.consent({...consent,eventStatus:"useractioncomplete"});
eq(a.window.adsbygoogle.length,1,"finish pending fill once");
a.consent(null,false);
eq(a.loads(),1,"CMP signal lost after grant");
a=fixture({pref:"yes"});
a.consent(consent);
a.consent({...consent,vendor:{consents:{755:false}}});
a.scripts[0].onload();
eq(a.window.adsbygoogle,undefined,"revocation while ad script in flight");
console.log(count+" regression assertions passed");
