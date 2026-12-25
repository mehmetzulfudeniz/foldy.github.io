const $=id=>document.getElementById(id);
const cfg=window.FOLDY_ANALYTICS_CONFIG;
const nf=new Intl.NumberFormat('tr-TR');
const idOk=id=>/^\d{4,20}$/.test(String(id||''));
const txt=(id,value)=>{$(id).textContent=value};
const show=(id,value=true)=>{$(id).hidden=!value};
const escCSV=value=>'"'+String(value).replace(/"/g,'""')+'"';
let appAuth, authFns, accessToken=null, selection=null, options=[], generation=0, liveTimer=null, traffic=[], reportBusy=false;
const toolLabels={view:'PDF görüntüleme',merge:'PDF birleştirme',edit:'PDF sayfa düzenleme',split:'PDF bölme',scan:'Belge tarama',imagepdf:'Görsel → PDF',pdfimage:'PDF → görsel',textpdf:'Metin → PDF',extract:'PDF → metin',ocr:'OCR',analyze:'Belge analizi',editor_export:'PDF düzenleyiciden dışa aktarım',editor_blank:'Boş PDF sayfası oluşturma',editor_open:'PDF düzenleyicide belge açma',google_login:'Google girişi'};
const fmtLabels={pdf:'PDF',image:'Görsel',docx:'Word',xlsx:'Excel',xls:'Excel 97–2003',pptx:'PowerPoint',jpg:'JPG',jpeg:'JPEG',png:'PNG',txt:'TXT',other:'Diğer'};
function labelTool(code){const m=/^convert_([a-z0-9]+)_([a-z0-9]+)$/.exec(code);return m?(fmtLabels[m[1]]||m[1].toUpperCase())+' → '+(fmtLabels[m[2]]||m[2].toUpperCase()):toolLabels[code]||code}
function notice(s){txt('notice',s||'');show('notice',!!s)}
function errText(err){
  if(err.status===401)return 'Google oturumunun süresi dolmuş. Çıkış yapıp yeniden giriş yapın.';
  if(err.status===403)return 'Google Analytics API erişimine izin verilmedi. API etkinleştirmesini, OAuth onayını ve Foldy GA4 mülkündeki görüntüleme yetkinizi kontrol edin.';
  if(err.status===429)return 'Google Analytics istek sınırına ulaşıldı. Bir süre sonra yeniden deneyin.';
  if(err.status===404)return 'GA4 mülk veya web akışı bulunamadı.';
  if(err.status===400)return 'Google Analytics rapor isteğini kabul etmedi. Mülk ve veri akışı kimliklerini kontrol edin.';
  return 'Analytics bağlantısı kurulamadı. İnternet bağlantısını ve Google ayarlarını kontrol edin.';
}
async function api(url,body){
  if(!accessToken)throw new Error('Not authenticated');
  const res=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+accessToken,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok){const err=new Error('Analytics API '+res.status);err.status=res.status;throw err;}
  return res.json();
}
function filter(name,value){return {filter:{fieldName:name,stringFilter:{matchType:'EXACT',value:String(value),caseSensitive:true}}}}
function historicalFilter(sel){return {andGroup:{expressions:[filter('streamId',sel.streamId),filter('hostName',cfg.hostname)]}}}
async function report(sel,days,metrics,dimensions=[],extra={}){
  const body={dateRanges:[{startDate:days===1?'today':(days-1)+'daysAgo',endDate:'today'}],metrics:metrics.map(name=>({name})),dimensions:dimensions.map(name=>({name})),dimensionFilter:historicalFilter(sel),...extra};
  return api('https://analyticsdata.googleapis.com/v1beta/properties/'+sel.propertyId+':runReport',body);
}
function values(result){return result.rows?.[0]?.metricValues?.map(x=>Number(x.value)||0)||[]}
function rows(result){return (result.rows||[]).map(r=>({label:r.dimensionValues?.map(v=>v.value).join(' / ')||'',values:r.metricValues?.map(v=>Number(v.value)||0)||[]}))}
function textNumber(id,n){txt(id,n===undefined?'—':nf.format(n))}
function duration(n){if(n===undefined)return '—';const s=Math.round(n);return Math.floor(s/60)+' dk '+s%60+' sn'}
function resetReport(){
  for(const id of ['live','today','users','views','duration','operations','logins'])txt(id,'—');
  txt('new-users','Yeni kullanıcı: —');txt('sessions','Oturum: —');txt('success-rate','Başarı oranı: —');txt('live-note','Gerçek zamanlı');
  for(const id of ['traffic-chart','tools','pages','countries','cities','returning','sources','devices','browsers','os']){const node=$(id);node.replaceChildren();node.textContent='Veriler bekleniyor.';node.classList.add('empty')}
  $('download').disabled=true;traffic=[];
}
function renderBars(id,data,labelMap={}){
  const node=$(id);node.replaceChildren();node.classList.remove('empty');
  if(!data.length){node.classList.add('empty');node.textContent='Henüz veri yok.';return}
  const max=Math.max(1,...data.map(x=>x.values.reduce((a,b)=>a+b,0)));
  for(const row of data.slice(0,12)){
    const item=document.createElement('div'),info=document.createElement('div'),name=document.createElement('span'),count=document.createElement('strong'),bar=document.createElement('div');
    item.className='barrow';info.className='barinfo';bar.className='barback';name.textContent=labelMap[row.label]||row.label;
    count.textContent=row.values.length===2?nf.format(row.values[0])+' başarılı · '+nf.format(row.values[1])+' hata':nf.format(row.values[0]||0);
    for(const [idx,n] of row.values.entries()){const part=document.createElement('div');part.className=idx?'barerror':'barfill';part.style.width=Math.max(0,n/max*100)+'%';bar.append(part)}
    info.append(name,count);item.append(info,bar);node.append(item);
  }
}
function chart(dateRows){
  traffic=dateRows;const node=$('traffic-chart');node.replaceChildren();node.classList.remove('empty');
  $('download').disabled=!dateRows.length;
  if(!dateRows.length){node.classList.add('empty');node.textContent='Bu dönem için henüz veri yok.';return}
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 680 245');
  const add=(tag,attrs={},content)=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(content!==undefined)n.textContent=content;svg.append(n);return n};
  const max=Math.max(1,...dateRows.map(r=>r.values[0]||0)),left=52,right=654,top=14,bottom=210;
  const x=i=>dateRows.length===1?(left+right)/2:left+i*(right-left)/(dateRows.length-1),y=n=>bottom-n/max*(bottom-top);
  for(let i=0;i<=4;i++){const n=Math.round(max*i/4),p=y(n);add('line',{x1:left,y1:p,x2:right,y2:p,stroke:'#dfe9ec','stroke-dasharray':'4 4'});add('text',{x:left-7,y:p+4,'text-anchor':'end',fill:'#627685','font-size':11},nf.format(n))}
  const coords=dateRows.map((r,i)=>[x(i),y(r.values[0]||0)]),line=coords.map(p=>p.join(',')).join(' ');
  add('polygon',{points:left+','+bottom+' '+line+' '+right+','+bottom,fill:'#d9f0eb'});add('polyline',{points:line,fill:'none',stroke:'#148779','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});
  const indices=[...new Set([0,Math.floor((dateRows.length-1)/2),dateRows.length-1])];
  for(const i of indices){const d=dateRows[i].label,caption=d.slice(6,8)+'.'+d.slice(4,6);add('text',{x:x(i),y:235,fill:'#627685','font-size':11,'text-anchor':i===0?'start':i===dateRows.length-1?'end':'middle'},caption)}
  if(dateRows.length<=31)for(let i=0;i<coords.length;i++){const [cx,cy]=coords[i],dot=add('circle',{cx,cy,r:3,fill:'#148779'});const title=document.createElementNS(ns,'title');title.textContent=dateRows[i].label+': '+nf.format(dateRows[i].values[0]);dot.append(title)}
  node.setAttribute('aria-label','Günlük aktif kullanıcı grafiği. En yüksek '+nf.format(max));node.append(svg);
}
function renderEvents(result){
  const map=new Map();let logins=0,ok=0,bad=0;
  for(const row of rows(result)){
    const m=/^foldy_(.+)_(success|error)$/.exec(row.label);
    if(!m)continue;const [_,name,status]=m,n=row.values[0]||0;
    if(name==='google_login'){if(status==='success')logins+=n;continue}
    const isAction=name!=='editor_blank'&&name!=='editor_open';
    if(isAction){if(status==='success')ok+=n;else bad+=n;}
    if(!map.has(name))map.set(name,[0,0]);
    map.get(name)[status==='success'?0:1]+=n;
  }
  renderBars('tools',[...map].map(([code,values])=>({label:labelTool(code),values})).sort((a,b)=>b.values[0]+b.values[1]-a.values[0]-a.values[1]));
  textNumber('operations',ok);textNumber('logins',logins);
  txt('success-rate','Başarı oranı: '+(ok+bad?nf.format(Math.round(ok/(ok+bad)*100))+'%':'—'));
}
function asError(id,err){const node=$(id);node.textContent='Rapor alınamadı.';node.classList.add('empty');if(err.status===401)notice(errText(err))}
async function refreshLive(sel,gen){
  try{
    const d=await api('https://analyticsdata.googleapis.com/v1beta/properties/'+sel.propertyId+':runRealtimeReport',{metrics:[{name:'activeUsers'}],dimensionFilter:filter('streamId',sel.streamId)});
    if(gen!==generation)return;
    textNumber('live',values(d)[0]||0);txt('live-note','Son 30 dk · '+new Date().toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}));
  }catch(e){if(gen===generation){txt('live','—');txt('live-note','Gerçek zamanlı rapor alınamadı');if(e.status===401)notice(errText(e))}}
}
async function refresh(){
  if(!selection||!accessToken||reportBusy)return;
  reportBusy=true;const gen=++generation,sel=selection,days=Number($('period').value);
  $('refresh').disabled=true;$('period').disabled=true;clearInterval(liveTimer);resetReport();notice('');txt('updated','Rapor yükleniyor…');txt('period-label','Son '+days+' gün aktif kullanıcı');
  try{
    // Verify actual Google property authorization before displaying the report.
    const aggregate=await report(sel,days,['activeUsers','newUsers','screenPageViews','sessions','averageSessionDuration']);
    if(gen!==generation)return;
    show('reports');const v=values(aggregate);textNumber('users',v[0]||0);txt('new-users','Yeni kullanıcı: '+nf.format(v[1]||0));textNumber('views',v[2]||0);txt('sessions','Oturum: '+nf.format(v[3]||0));txt('duration',duration(v[4]||0));
    txt('stream-label',sel.label+' · Web akışı '+sel.streamId);
    const sorted=(dim,metric)=>({orderBys:[{metric:{metricName:metric},desc:true}],limit:12});
    const jobs=[
      ['today',()=>report(sel,1,['activeUsers']),r=>textNumber('today',values(r)[0]||0)],
      ['traffic-chart',()=>report(sel,days,['activeUsers'],['date'],{orderBys:[{dimension:{dimensionName:'date'}}],limit:100}),r=>chart(rows(r))],
      ['tools',()=>report(sel,days,['eventCount'],['eventName'],{dimensionFilter:{andGroup:{expressions:[historicalFilter(sel),{filter:{fieldName:'eventName',stringFilter:{matchType:'BEGINS_WITH',value:'foldy_',caseSensitive:true}}}]}},limit:500}),renderEvents],
      ['pages',()=>report(sel,days,['screenPageViews'],['pagePath'],sorted('pagePath','screenPageViews')),r=>renderBars('pages',rows(r),{'/':'Ana Sayfa','/index.html':'Ana Sayfa','/editor.html':'PDF Düzenleyici','/converter.html':'Dönüştürücü','/studio.html':'PDF Studio'})],
      ['countries',()=>report(sel,days,['activeUsers'],['country'],sorted('country','activeUsers')),r=>renderBars('countries',rows(r))],
      ['cities',()=>report(sel,days,['activeUsers'],['city'],sorted('city','activeUsers')),r=>renderBars('cities',rows(r))],
      ['returning',()=>report(sel,days,['activeUsers'],['newVsReturning'],sorted('newVsReturning','activeUsers')),r=>renderBars('returning',rows(r),{new:'Yeni',returning:'Geri dönen'})],
      ['sources',()=>report(sel,days,['sessions'],['sessionSourceMedium'],sorted('sessionSourceMedium','sessions')),r=>renderBars('sources',rows(r))],
      ['devices',()=>report(sel,days,['activeUsers'],['deviceCategory'],sorted('deviceCategory','activeUsers')),r=>renderBars('devices',rows(r),{desktop:'Masaüstü',mobile:'Mobil',tablet:'Tablet'})],
      ['browsers',()=>report(sel,days,['activeUsers'],['browser'],sorted('browser','activeUsers')),r=>renderBars('browsers',rows(r))],
      ['os',()=>report(sel,days,['activeUsers'],['operatingSystem'],sorted('operatingSystem','activeUsers')),r=>renderBars('os',rows(r))]
    ];
    // Bounded concurrency keeps the Data API quota and the UI responsive.
    let failed=0;
    const live=refreshLive(sel,gen);
    for(let i=0;i<jobs.length;i+=3){
      await Promise.all(jobs.slice(i,i+3).map(async ([id,load,paint])=>{try{const r=await load();if(gen===generation)paint(r)}catch(e){if(gen===generation){failed++;if(id==='today')txt('today','—');else asError(id,e)}}}));
      if(gen!==generation)return;
    }
    await live;
    if(gen!==generation)return;
    txt('updated','Son güncelleme: '+new Date().toLocaleString('tr-TR'));
    if(failed)notice(failed+' rapor alınamadı. Google Analytics ayarlarını kontrol edin veya daha sonra tekrar deneyin.');
    else if(!cfg.trackingEnabled)notice('Rapor erişimi sağlandı. Foldy’nin yeni ziyaret ölçümü henüz yapılandırılmadı; görünen veriler varsa mevcut GA4 geçmişidir.');
    liveTimer=setInterval(()=>{if(!document.hidden&&accessToken&&generation===gen)refreshLive(sel,gen)},60000);
  }catch(err){if(gen===generation){show('reports',false);notice(errText(err));txt('updated','Rapor alınamadı');if(!cfg.propertyId)show('manual')}}
  finally{if(gen===generation){$('refresh').disabled=false;$('period').disabled=false;reportBusy=false;}}
}
async function streamsFor(propertyName){
  let pageToken,all=[];
  do{const d=await api('https://analyticsadmin.googleapis.com/v1beta/'+propertyName+'/dataStreams?pageSize=100'+(pageToken?'&pageToken='+encodeURIComponent(pageToken):''));all.push(...(d.dataStreams||[]));pageToken=d.nextPageToken;}while(pageToken&&all.length<500);
  return all;
}
async function discover(){
  show('property-choice',false);show('manual',false);notice('Foldy web veri akışı aranıyor…');
  const gen=generation;
  try{
    if(idOk(cfg.propertyId)&&idOk(cfg.streamId)){selection={propertyId:String(cfg.propertyId),streamId:String(cfg.streamId),label:'Foldy Web'};notice('');return refresh()}
    let accounts=[],token;
    do{const d=await api('https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=100'+(token?'&pageToken='+encodeURIComponent(token):''));accounts.push(...(d.accountSummaries||[]));token=d.nextPageToken;}while(token&&accounts.length<500);
    const props=accounts.flatMap(a=>a.propertySummaries||[]).filter(p=>/^properties\/\d+$/.test(p.property));
    const matches=[];
    for(const property of props.slice(0,100)){
      if(gen!==generation)return;
      let streams;try{streams=await streamsFor(property.property)}catch(err){if(err.status===403)continue;throw err}
      for(const s of streams){let host='';try{host=new URL(s.webStreamData?.defaultUri||'').hostname}catch{}
        if(s.type!=='WEB_DATA_STREAM'||host!==cfg.hostname)continue;
        const streamId=s.name?.split('/').at(-1),propertyId=property.property.split('/').at(-1);
        if(idOk(streamId)&&idOk(propertyId))matches.push({propertyId,streamId,label:property.displayName+' / '+s.displayName});
      }
    }
    if(gen!==generation)return;
    options=matches;notice('');
    if(matches.length===1){selection=matches[0];return refresh()}
    if(!matches.length){notice('Foldy alan adıyla eşleşen erişilebilir bir GA4 web akışı bulunamadı. Önce Firebase–Analytics bağlantısını ve web akışı adresini kontrol edin.');show('manual');return}
    const select=$('property-select');select.replaceChildren();for(const [i,item]of options.entries()){const option=document.createElement('option');option.value=String(i);option.textContent=item.label;select.append(option)}show('property-choice');
  }catch(e){if(gen===generation){notice(errText(e)+' Otomatik keşif için Google Analytics Admin API de etkin olmalıdır.');show('manual')}}
}
async function logout(){
  generation++;clearInterval(liveTimer);accessToken=null;selection=null;options=[];reportBusy=false;$('refresh').disabled=false;$('period').disabled=false;resetReport();notice('');txt('identity','');show('reports',false);show('dashboard',false);show('logout',false);show('login');$('signin').disabled=false;txt('login-status','Google hesabınızla giriş yapın.');try{await authFns.signOut(appAuth)}catch{}
}
async function login(){
  if(!appAuth)return;
  $('signin').disabled=true;txt('login-status','Google hesabınızın Analytics salt-okunur izni isteniyor…');
  try{
    const provider=new authFns.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/analytics.readonly');
    provider.setCustomParameters({prompt:'select_account'});
    const result=await authFns.signInWithPopup(appAuth,provider);
    const cred=authFns.GoogleAuthProvider.credentialFromResult(result);
    if(!cred?.accessToken)throw new Error('Analytics token unavailable');
    accessToken=cred.accessToken;generation++;txt('identity',result.user.displayName||'Google hesabı');show('login',false);show('dashboard');show('logout');await discover();
  }catch(e){accessToken=null;try{await authFns.signOut(appAuth)}catch{};const messages={'auth/popup-closed-by-user':'Giriş penceresi kapatıldı.','auth/popup-blocked':'Tarayıcı giriş penceresini engelledi. Açılır pencereye izin verin.','auth/unauthorized-domain':'Firebase Authentication yetkili alan adlarına foldy.lumivexsoft.com eklenmeli.','auth/operation-not-allowed':'Firebase Authentication Google sağlayıcısı etkinleştirilmeli.'};txt('login-status',messages[e.code]||'Google girişi tamamlanamadı. Firebase ve OAuth ayarlarını kontrol edin.');$('signin').disabled=false}
}
$('signin').onclick=login;$('logout').onclick=logout;
$('connect').onclick=()=>{const next=options[Number($('property-select').value)];if(next){selection=next;show('property-choice',false);refresh()}};
$('manual-connect').onclick=()=>{const propertyId=$('property-id').value.trim(),streamId=$('stream-id').value.trim();if(!idOk(propertyId)||!idOk(streamId)){notice('Her iki alan da sayısal GA4 kimliği olmalıdır.');return}selection={propertyId,streamId,label:'Foldy Web (elle girilen akış)'};show('manual',false);refresh()};
$('period').onchange=()=>{if(reportBusy)return;refresh()};$('refresh').onclick=refresh;
$('download').onclick=()=>{if(!traffic.length)return;const body='\uFEFF'+[['Tarih','Aktif kullanıcı'],...traffic.map(r=>[r.label,r.values[0]])].map(r=>r.map(escCSV).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='foldy-ziyaret-raporu.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
txt('tracking-status','GA4 izleme: '+(cfg?.trackingEnabled&&cfg.measurementId?'yapılandırılmış':'kurulum bekliyor')+' · Clarity: '+(cfg?.clarityEnabled&&cfg.clarityProjectId?'ana sayfa için yapılandırılmış':'kurulum bekliyor')+'. Search Console doğrulaması kendi konsolundan yönetilir.');
try{
  if(!cfg||location.hostname!==cfg.hostname)throw new Error('Unsupported hostname');
  const [{initializeApp},f]=await Promise.all([import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js')]);authFns=f;
  // Separate app/auth instance: manager login does not affect the document editor's session.
  appAuth=f.getAuth(initializeApp(cfg.firebase,'foldy-admin'));
  await f.setPersistence(appAuth,f.inMemoryPersistence);
  $('signin').disabled=false;txt('login-status','Yetkili Analytics Google hesabınızla devam edin.');
}catch{txt('login-status','Firebase bağlantısı kurulamadı. Sayfayı yenileyin veya bağlantınızı kontrol edin.')}
