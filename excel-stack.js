/* Foldy Web | PDF → one continuous, editable Excel sheet.
 * Layout coordinates use the page's own units, with a top-left origin.
 * No PDF content leaves the browser. Artwork is cropped from each input page.
 */
(function (root) {
  'use strict';
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const XDR = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
  const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const esc = v => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]/gu, '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const rel = (id,type,path) => '<Relationship Id="rId'+id+'" Type="'+R+'/'+type+'" Target="'+path+'"/>';
  const rels = s => decl+'<Relationships xmlns="'+REL+'">'+s+'</Relationships>';
  const override = (part,type) => '<Override PartName="/xl/'+part+'.xml" ContentType="application/vnd.openxmlformats-officedocument.'+type+'+xml"/>';
  function col(n) {
    let s='';
    for (n++; n; n=Math.floor((n-1)/26)) s=String.fromCharCode(65+(n-1)%26)+s;
    return s;
  }
  function canvas(w,h) {
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h));
    return c;
  }
  const free = c => { if (c) c.width=c.height=1 };
  const COLUMNS=122, COL_PX=12, WIDTH=COLUMNS*COL_PX;
  const columnAt = x => clamp(Math.round(x/COL_PX),0,COLUMNS);
  const keyOf = (x,y) => y*COLUMNS+x;
  const palette=['','', 'D0D2D3','0089CB','949699','FFFFFF','F2F5F6'];
  // Only numeric measurements become numbers. Do not coerce part IDs or literal "=" text.
  function measurement(raw, automatic) {
    if (typeof raw==='number') return [raw,164];
    const s=String(raw??'').trim();
    let m=s.match(/^(-?\d{1,10})[,.](\d{3})\s*(kg\/m)?$/i);
    if (m && (!automatic || m[3] || m[1]==='0' || s.includes(',')))
      return [Number(m[1]+'.'+m[2]),m[3]?165:164];
    if (!automatic && (m=s.match(/^(\d{1,5})[,.](\d)\s*mm$/i))) return [Number(m[1]+'.'+m[2]),166];
    return [s,0];
  }

  // Office theme for newly inserted text, not just the imported cells.
  const theme="<?xml version=\"1.0\" encoding=\"utf-8\"?><a:theme name=\"Foldy\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\"><a:themeElements><a:clrScheme name=\"Foldy\"><a:dk1><a:sysClr val=\"windowText\" lastClr=\"000000\" /></a:dk1><a:lt1><a:sysClr val=\"window\" lastClr=\"FFFFFF\" /></a:lt1><a:dk2><a:srgbClr val=\"0E2841\" /></a:dk2><a:lt2><a:srgbClr val=\"E8E8E8\" /></a:lt2><a:accent1><a:srgbClr val=\"087E90\" /></a:accent1><a:accent2><a:srgbClr val=\"E97132\" /></a:accent2><a:accent3><a:srgbClr val=\"196B24\" /></a:accent3><a:accent4><a:srgbClr val=\"0F9ED5\" /></a:accent4><a:accent5><a:srgbClr val=\"A02B93\" /></a:accent5><a:accent6><a:srgbClr val=\"4EA72E\" /></a:accent6><a:hlink><a:srgbClr val=\"467886\" /></a:hlink><a:folHlink><a:srgbClr val=\"96607D\" /></a:folHlink></a:clrScheme><a:fontScheme name=\"Office\"><a:majorFont><a:latin typeface=\"Calibri\" /><a:ea typeface=\"Calibri\" /><a:cs typeface=\"Calibri\" /></a:majorFont><a:minorFont><a:latin typeface=\"Calibri\" /><a:ea typeface=\"Calibri\" /><a:cs typeface=\"Calibri\" /></a:minorFont></a:fontScheme><a:fmtScheme name=\"Foldy\"><a:fillStyleLst><a:solidFill><a:schemeClr val=\"phClr\" /></a:solidFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"67000\" /><a:lumMod val=\"110000\" /><a:satMod val=\"105000\" /></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"73000\" /><a:lumMod val=\"105000\" /><a:satMod val=\"103000\" /></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:tint val=\"81000\" /><a:lumMod val=\"105000\" /><a:satMod val=\"109000\" /></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\" /></a:gradFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"94000\" /><a:lumMod val=\"102000\" /><a:satMod val=\"103000\" /></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:shade val=\"100000\" /><a:lumMod val=\"100000\" /><a:satMod val=\"110000\" /></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"78000\" /><a:lumMod val=\"99000\" /><a:satMod val=\"120000\" /></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\" /></a:gradFill></a:fillStyleLst><a:lnStyleLst><a:ln w=\"12700\"><a:solidFill><a:schemeClr val=\"phClr\" /></a:solidFill><a:prstDash val=\"solid\" /></a:ln><a:ln w=\"19050\"><a:solidFill><a:schemeClr val=\"phClr\" /></a:solidFill><a:prstDash val=\"solid\" /></a:ln><a:ln w=\"25400\"><a:solidFill><a:schemeClr val=\"phClr\" /></a:solidFill><a:prstDash val=\"solid\" /></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst /></a:effectStyle><a:effectStyle><a:effectLst /></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad=\"57150\" dist=\"19050\" dir=\"5400000\"><a:srgbClr val=\"000000\"><a:alpha val=\"63000\" /></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val=\"phClr\" /></a:solidFill><a:solidFill><a:schemeClr val=\"phClr\"><a:tint val=\"95000\" /><a:satMod val=\"170000\" /></a:schemeClr></a:solidFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"93000\" /><a:shade val=\"98000\" /><a:lumMod val=\"102000\" /><a:satMod val=\"150000\" /></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"98000\" /><a:shade val=\"90000\" /><a:lumMod val=\"103000\" /><a:satMod val=\"130000\" /></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"63000\" /><a:satMod val=\"120000\" /></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\" /></a:gradFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>";

  function styles() {
    const fonts=[], edges=[], xfs=[];
    const add=(arr,s)=>{let k=arr.indexOf(s);if(k===-1) k=arr.push(s)-1;return k};
    function style(size=11,bold=false,fg='212126',bg=0,border=0,num=0,align='center',multi=false) {
      const font=add(fonts,'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+fg+'"/><name val="Calibri"/><family val="2"/></font>');
      const edge=add(edges,'<border>'+['left','right','top','bottom'].map((name,i)=>
        (border & (1<<i))?'<'+name+' style="thin"><color rgb="FF'+(border&16?'9A9B9E':'3D3A3A')+'"/></'+name+'>':'<'+name+'/>').join('')+'<diagonal/></border>');
      return add(xfs,'<xf numFmtId="'+num+'" fontId="'+font+'" fillId="'+bg+'" borderId="'+edge+'" xfId="0" applyFont="1" applyAlignment="1" applyNumberFormat="1" applyFill="1" applyBorder="1"><alignment vertical="center" horizontal="'+align+'" '+(multi?'wrapText="1"':'shrinkToFit="1"')+'/></xf>');
    }
    style();
    const tag=(n,a)=>'<'+n+' count="'+a.length+'">'+a.join('')+'</'+n+'>';
    const fills=palette.map((c,i)=>i<2?'<fill><patternFill patternType="'+(i?'gray125':'none')+'"/></fill>':
      '<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>');
    function xml(){
      return decl+'<styleSheet xmlns="'+NS+'"><numFmts count="3"><numFmt numFmtId="164" formatCode="0.000"/><numFmt numFmtId="165" formatCode="0.000&quot; Kg/m&quot;"/><numFmt numFmtId="166" formatCode="0.0&quot; mm&quot;"/></numFmts>'+
        tag('fonts',fonts)+tag('fills',fills)+tag('borders',edges)+'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+tag('cellXfs',xfs)+
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    }
    return {style,xml};
  }

  // Encode just the designated region. Optional cutouts isolate neighbouring parts of L-shaped drawings.
  async function crop(c,page,item) {
    const [x,y,r,b]=item[7]||item;
    const sx=c.width/page.width,sy=c.height/page.height;
    const inset=item[5]==='bi'?Math.max(1,Math.round((page.auto?1.3:.74)*sx)):0;
    const x0=Math.max(0,Math.round(x*sx)+inset), y0=Math.max(0,Math.round(y*sy)+inset);
    const w=Math.max(1,Math.min(c.width,Math.round(r*sx)-inset)-x0);
    const h=Math.max(1,Math.min(c.height,Math.round(b*sy)-inset)-y0);
    const tile=canvas(w,h),ctx=tile.getContext('2d');
    try {
      ctx.drawImage(c,x0,y0,w,h,0,0,w,h);
      for (const [l,t,rr,bb] of item[6]||[]) {
        const mask=[Math.floor(l*sx)-x0,Math.floor(t*sy)-y0,Math.ceil(rr*sx)-Math.floor(l*sx),Math.ceil(bb*sy)-Math.floor(t*sy)];
        // Transparent black at a crop boundary can print with a hairline in office viewers.
        const overlap=page.auto||(!item[7]&&page.items.some(o=>o!==item&&o[0]<rr&&o[2]>l&&o[1]<bb&&o[3]>t));
        if(overlap)ctx.clearRect(...mask);
        ctx.fillStyle=overlap?'rgba(255,255,255,0.004)':'#fff';
        ctx.fillRect(...mask);
      }
      const blob=await new Promise(resolve=>tile.toBlob(resolve,'image/png'));
      if (!blob) throw Error('PNG');
      return {bytes:new Uint8Array(await blob.arrayBuffer()),w,h};
    } finally {free(tile)}
  }
  function anchor(row,x,y,right,bottom) {
    const u=n=>Math.max(0,Math.round(n*9525));
    const marker=(tag,px,py)=>{
      const c=Math.min(COLUMNS-1,Math.floor(px/COL_PX));
      return '<xdr:'+tag+'><xdr:col>'+c+'</xdr:col><xdr:colOff>'+u(px-c*COL_PX)+'</xdr:colOff><xdr:row>'+py.row+'</xdr:row><xdr:rowOff>'+u(py.offset)+'</xdr:rowOff></xdr:'+tag+'>';
    };
    return '<xdr:twoCellAnchor editAs="oneCell">'+marker('from',x,row(y))+marker('to',right,row(bottom));
  }
  // Native vector corners keep the colour bands editable without flattening a page.
  function corner(id,row,scale,item,tr) {
    const [l,t,r,b,,fmt]=item;
    const right=fmt.endsWith('R'),bottom=fmt.includes('B');
    const pt=(x,y)=>'<a:pt x="'+(right?10000-x:x)+'" y="'+(bottom?10000-y:y)+'"/>';
    const geometry='<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/>'+
      '<a:pathLst><a:path w="10000" h="10000"><a:moveTo>'+pt(0,0)+'</a:moveTo><a:lnTo>'+pt(10000,0)+
      '</a:lnTo><a:cubicBezTo>'+pt(4477,0)+pt(0,4477)+pt(0,10000)+'</a:cubicBezTo><a:close/></a:path></a:pathLst></a:custGeom>';
    const name=tr('Köşe ','Corner ')+id;
    return anchor(row,columnAt(l*scale)*COL_PX,Math.round(t*scale),columnAt(r*scale)*COL_PX,Math.round(b*scale))+
      '<xdr:sp><xdr:nvSpPr><xdr:cNvPr id="'+id+'" name="'+name+'"/><xdr:cNvSpPr/></xdr:nvSpPr><xdr:spPr>'+geometry+
      '<a:solidFill><a:srgbClr val="'+(fmt.startsWith('outer')?palette[2]:'FFFFFF')+'"/></a:solidFill><a:ln><a:noFill/></a:ln></xdr:spPr></xdr:sp><xdr:clientData/></xdr:twoCellAnchor>';
  }
  function picture(id,row,x,y,right,bottom,name) {
    const title=esc(name);
    return anchor(row,x,y,right,bottom)+
      '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+id+'" name="'+title+'" descr="'+title+'"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>'+
      '<xdr:blipFill><a:blip r:embed="rId'+id+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'+
      '<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>';
  }

  function writer(Zip,tr) {
    const zip=new Zip(), st=styles(), allRows=[], merges=[], drawings=[], images=[], breaks=[], names=[];
    const pen=canvas(1,1).getContext('2d');
    let textCount=0,totalBytes=0,printScale=48;
    async function append(source,page,index) {
      const {width,height,items}=page, scale=WIDTH/width;
      const base=allRows.length, H=Math.round(height*scale);
      printScale=Math.min(printScale,Math.max(10,Math.floor(106000/H)));
      const ys=new Set([0,H]);
      const at=y=>clamp(Math.round(y*scale),0,H);
      const cells=items.filter(i=>i[5]!=='img'&&!/^(outer|inner)/.test(i[5]));
      for(const item of cells){ys.add(at(item[1]));ys.add(at(item[3]))}
      // Enforce Excel's maximum row height even on pages with a single large drawing.
      const lines=[0];
      for(const end of [...ys].sort((a,b)=>a-b)){
        let last=lines.at(-1);
        const n=Math.ceil((end-last)/420);
        for(let j=1;j<=n;j++) lines.push(last+Math.round(j*(end-last)/n));
      }
      if(allRows.length+lines.length>1048576)throw Error(tr('Excel satır sınırı aşıldı.','Excel row limit exceeded.'));
      const rows=lines.slice(1).map((v,i)=>({height:(v-lines[i])*.75,cols:new Map()}));
      const occupied=new Set();
      function pos(y) {
        let k=0;
        while(k+1<rows.length && lines[k+1]<=y) k++;
        return {row:base+k,offset:y-lines[k]};
      }
      function place(item) {
        const [x,y,r,b,raw,fmt]=item;
        const k=String(fmt), boxed=/^b(?:i|\d)/.test(k), under=/^u|^line/.test(k);
        const l=clamp(columnAt(x*scale),0,COLUMNS-1), t=lines.indexOf(at(y));
        const end=Math.max(l+1,columnAt(r*scale)), stop=lines.indexOf(at(b));
        if(t<0||stop<=t) return;
        const back=k==='margin';
        if(back) {
          for(let j=t;j<stop;j++)for(let i=l;i<end;i++)rows[j].cols.set(i,{s:st.style(11,false,'212126',2)});
          return;
        }
        const [v,num]=measurement(raw,page.auto);
        const multi=typeof v==='string'&&v.includes('\n');
        const heading=k.startsWith('head'),blue=k.startsWith('blue'), foot=k.startsWith('foot');
        const bold=heading||k.startsWith('strong')||(blue&&parseFloat(k.slice(4))>=19);
        const fg=heading?'FFFFFF':blue?'007CC4':foot?'313336':'231F20', bg=heading?3:foot?4:0;
        const align=(k.endsWith('L')||k.startsWith('left'))?'left':k.endsWith('R')?'right':'center';
        const desired=(parseFloat(k.match(/\d+(?:\.\d+)?/)?.[0])||10)*scale*.75;
        const parts=String(raw??'').split('\n');
        pen.font=(bold?'bold ':'')+'100px Calibri, Arial, sans-serif';
        const m=Math.max(1,...parts.map(p=>pen.measureText(p).width/100));
        const available=(end-l)*COL_PX-5;
        const size=Math.max(3,Math.floor(2*Math.min(desired,available*.72/m,
          (lines[stop]-lines[t])*.75/(parts.length*1.24)))/2);
        const border=(boxed?15:under?8:0)|(k==='line'?16:0);
        const s=st.style(size,bold,fg,bg,border,num,align,multi);
        for(let a=t;a<stop;a++)for(let c=l;c<end;c++){
          if(occupied.has(keyOf(c,a))) return false;
        }
        const from=col(l)+(base+t+1),to=col(end-1)+(base+stop);
        if(from!==to) merges.push('<mergeCell ref="'+from+':'+to+'"/>');
        for(let a=t;a<stop;a++)for(let c=l;c<end;c++){
          occupied.add(keyOf(c,a));
          if(a===t&&c===l){ rows[a].cols.set(c,{s,v}); continue }
          const sides=border&((c===l?1:0)|(c===end-1?2:0)|(a===t?4:0)|(a===stop-1?8:0)|16);
          if(bg||(sides&15))rows[a].cols.set(c,{s:st.style(11,false,fg,bg,sides)});
        }
        if(v!=='') textCount++;
        return true;
      }
      for(const item of cells){
        if(place(item)===false && !page.auto)throw Error(tr('Çakışan alan, sayfa ','Overlapping region on page ')+index+' ('+item.slice(0,5).join(', ')+')');
      }
      for(const item of items){
        if(item[5]!=='img'&&item[5]!=='bi')continue;
        const [x,y,r,b]=item, table=item[5]==='bi';
        const {bytes,w,h}=await crop(source,page,item);
        totalBytes+=bytes.byteLength;
        if(totalBytes>130*1024*1024)throw Error(tr('Görsel boyutu sınırı aşıldı. Çözünürlüğü düşürün.','Image size limit reached. Reduce resolution.'));
        const id=drawings.length+1, path='part'+id+'.png';
        const x0=table?columnAt(x*scale)*COL_PX+2:x*scale, x1=table?columnAt(r*scale)*COL_PX-2:r*scale;
        const y0=y*scale+(table?2:0), y1=b*scale-(table?2:0);
        const ratio=Math.min((x1-x0)/w,(y1-y0)/h);
        if(!(ratio>0))continue;
        const left=Math.max(0,(x0+x1-w*ratio)/2), top=Math.max(0,(y0+y1-h*ratio)/2);
        const label=items.find(it=>it[4]&&it[0]>=r-2 && Math.abs(it[1]-y)<1);
        const nearby=items.find(it=>typeof it[4]==='string'&&/^[A-Z]{1,3}-?\d{3,5}-\d\d$/.test(it[4])&&it[1]>=b-1&&it[1]-b<45&&it[0]>=x-20&&it[0]<r);
        const code=(table?label:nearby)?.[4];
        const name=tr('Sayfa ','Page ')+index+' · '+(code?String(code).slice(0,60)+' · ':'')+tr('Görsel ','Picture ')+id;
        zip.file('xl/media/'+path,bytes,{compression:'STORE'});
        drawings.push(picture(id,pos,left,top,left+w*ratio,top+h*ratio,name));
        images.push(rel(id,'image','../media/'+path));
      }
      for(const item of items){
        if(/^(outer|inner)/.test(item[5]))drawings.push(corner(drawings.length+1,pos,scale,item,tr));
      }
      for(const row of rows){
        const n=allRows.length+1;
        const xml=[...row.cols].sort((a,b)=>a[0]-b[0]).map(([i,{s,v}])=>{
          const open='<c r="'+col(i)+n+'" s="'+s+'"';
          if(v==null||v==='')return open+'/>';
          if(typeof v==='number')return open+' t="n"><v>'+v+'</v></c>';
          return open+' t="inlineStr"><is><t xml:space="preserve">'+esc(v.slice(0,32767))+'</t></is></c>';
        }).join('');
        allRows.push('<row r="'+n+'" ht="'+row.height+'" customHeight="1">'+xml+'</row>');
      }
      if(base)breaks.push('<brk id="'+base+'" min="0" max="16383" man="1"/>');
      names.push({id:tr('Sayfa_','Page_')+String(index).padStart(3,'0'),row:base+1});
    }
    async function finish(name){
      const sheet=String(name||tr('Belge','Document')).replace(/[\\\/?*:[\]]/g,' ').slice(0,31).replace(/^'+|'+$/g,'')||'PDF';
      const target="'"+esc(sheet.replaceAll("'","''"))+"'!",last=col(COLUMNS-1);
      const named=names.map(n=>'<definedName name="'+n.id+'">'+target+'$A$'+n.row+'</definedName>').join('');
      const has=drawings.length>0, end=last+allRows.length;
      zip.file('xl/styles.xml',st.xml());
      zip.file('xl/theme/theme1.xml',theme);
      zip.file('xl/worksheets/sheet1.xml',decl+'<worksheet xmlns="'+NS+'" xmlns:r="'+R+'">'+
        '<sheetPr><pageSetUpPr fitToPage="0"/></sheetPr><dimension ref="A1:'+end+'"/>'+
        '<sheetViews><sheetView showGridLines="0" zoomScale="65" zoomScaleNormal="65" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+
        '<cols><col min="1" max="'+COLUMNS+'" width="'+(Math.round(COL_PX/7*256)/256)+'" customWidth="1"/></cols>'+
        '<sheetData>'+allRows.join('')+'</sheetData>'+(merges.length?'<mergeCells count="'+merges.length+'">'+merges.join('')+'</mergeCells>':'')+
        '<printOptions horizontalCentered="1"/><pageMargins left="0.16" right="0.16" top="0.16" bottom="0.16" header="0" footer="0"/>'+
        '<pageSetup paperSize="9" scale="'+printScale+'" orientation="portrait"/>'+
        (breaks.length?'<rowBreaks count="'+breaks.length+'" manualBreakCount="'+breaks.length+'">'+breaks.join('')+'</rowBreaks>':'')+
        (has?'<drawing r:id="rId1"/>':'')+'</worksheet>');
      if(has){
        zip.file('xl/worksheets/_rels/sheet1.xml.rels',rels(rel(1,'drawing','../drawings/drawing1.xml')));
        zip.file('xl/drawings/_rels/drawing1.xml.rels',rels(images.join('')));
        zip.file('xl/drawings/drawing1.xml',decl+'<xdr:wsDr xmlns:xdr="'+XDR+'" xmlns:a="'+A+'" xmlns:r="'+R+'">'+drawings.join('')+'</xdr:wsDr>');
      }
      zip.file('_rels/.rels',rels(rel(1,'officeDocument','xl/workbook.xml')));
      zip.file('xl/_rels/workbook.xml.rels',rels(rel(1,'worksheet','worksheets/sheet1.xml')+rel(2,'styles','styles.xml')+rel(3,'theme','theme/theme1.xml')));
      zip.file('xl/workbook.xml',decl+'<workbook xmlns="'+NS+'" xmlns:r="'+R+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="'+esc(sheet)+'" sheetId="1" r:id="rId1"/></sheets>'+
        '<definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">'+target+'$A$1:$'+last+'$'+allRows.length+'</definedName>'+named+'</definedNames>'+
        '<calcPr calcMode="autoNoTable" iterate="1" iterateCount="100" iterateDelta="0.001"/></workbook>');
      zip.file('[Content_Types].xml',decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>'+
        override('workbook','spreadsheetml.sheet.main')+override('styles','spreadsheetml.styles')+override('theme/theme1','theme')+override('worksheets/sheet1','spreadsheetml.worksheet')+(has?override('drawings/drawing1','drawing'):'')+'</Types>');
      return zip.generateAsync({type:'blob',mimeType:MIME,compression:'DEFLATE',compressionOptions:{level:3}});
    }
    return {append,finish,stats:()=>[textCount,images.length]};
  }

  function validProfile(p,count) {
    if(!p||p.format!=='foldy-layout/1'||!Array.isArray(p.pages)||p.pages.length!==count||
      typeof p.name!=='string'||p.name.length>80||![p.width,p.height].every(v=>Number.isFinite(v)&&v>=100&&v<=5000)||
      p.height>p.width*5||p.height<p.width/5||!/^[a-f0-9]{64}$/.test(p.sha256)) return false;
    const rect=a=>Array.isArray(a)&&a.length>=4&&a.slice(0,4).every(Number.isFinite)&&a[0]>=0&&a[1]>=0&&
      a[2]>a[0]&&a[3]>a[1]&&a[2]<=p.width+.1&&a[3]<=p.height+.1;
    let budget=0, fields=0;
    return p.pages.every(list=>Array.isArray(list)&&list.length>0&&list.length<=1500&&list.every(it=>{
      if(!rect(it)||it.length<6||it.length>8||++fields>20000)return false;
      const [,,,,v,k,masks,source]=it;
      if(v!==null&&!Number.isFinite(v)&&(typeof v!=='string'||v.length>4096))return false;
      if(!(typeof k==='string'||typeof k==='number')||
         !/^(?:img|bi|margin|line|(?:outer|inner)[TB][LR]|(?:blue|foot|head|strong|left|u|b)?\d{1,2}(?:\.\d)?[LR]?)$/.test(k))return false;
      if(masks&&(!Array.isArray(masks)||masks.length>100||!masks.every(rect)))return false;
      if(source&&!rect(source))return false;
      if(k==='img'||k==='bi'){
        const [x,y,r,b]=source||it;
        budget+=(r-x)*(b-y)/(p.width*p.height);
      }
      return budget<=count*3;
    }));
  }
  async function readProfile(file,src,count,tr) {
    if(!file)return null;
    const invalid=tr('Geçersiz Foldy şablonu.','Invalid Foldy template.');
    if(file.size>2*1024*1024) throw Error(invalid);
    let p;
    try{p=JSON.parse(await file.text())}catch{throw Error(invalid)}
    if(!validProfile(p,count))throw Error(invalid);
    if(!globalThis.crypto?.subtle)throw Error(tr('Şablon için Foldy’yi HTTPS üzerinden açın.','Open Foldy over HTTPS to verify a template.'));
    const hash=await crypto.subtle.digest('SHA-256',await src.arrayBuffer());
    const hex=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
    if(hex!==p.sha256)throw Error(tr('Bu şablon seçtiğiniz belgenin bu sürümüne ait değil. Orijinal PDF’yi seçin veya şablonu kaldırın.',
      'Template does not match this document version. Select the original PDF or clear the template.'));
    return p;
  }
  async function convert({zipCtor,doc,sourceImage,pdfAPI,renderPDF,renderImage,recognize,profileFile,autoProfile,ocr='auto',lang='tr',onProgress=()=>{},onNotice=()=>{}}) {
    const tr=(a,b)=>lang==='en'?b:a;
    const count=doc?doc.numPages:1;
    let profile=await readProfile(profileFile,sourceImage,count,tr);
    if(!profile&&autoProfile){
      try{profile=await readProfile(new Blob([autoProfile]),sourceImage,count,tr)}
      catch{onNotice(tr('Kayıtlı şablon bu dosyayla eşleşmedi. Otomatik yerleşim kullanıldı.',
        'Saved template did not match this file. Automatic layout was used.'))}
    }
    const book=writer(zipCtor,tr);
    const ctx={recognize,ocr,tr,onNotice,pdfAPI};
    for(let i=1;i<=count;i++){
      let c,p;
      try{
        onProgress(i,count,!!profile);
        p=doc?await doc.getPage(i):null;
        c=doc?await renderPDF(doc,i):await renderImage(sourceImage);
        const layout=profile?{width:profile.width,height:profile.height,items:profile.pages[i-1]}:await detectPage(c,p,ctx);
        await book.append(c,layout,i);
      }finally{
        free(c);
        if(p)p.cleanup();
      }
      if(i%3===0) await new Promise(resolve=>setTimeout(resolve,0));
    }
    const [texts,pics]=book.stats();
    const result=await book.finish(profile?.name);
    onNotice(tr('Tek sekme • '+count+' sayfa • '+texts+' dolu hücre • '+pics+' ayrı görsel',
      'One worksheet • '+count+' pages • '+texts+' populated cells • '+pics+' individual pictures'));
    if(profile)onNotice(tr('Belgeye özel şablon uygulandı. Çizimlerin içindeki ölçüler görsele dahildir.',
      'Document template applied. Dimensions within the drawings remain part of the pictures.'));
    return result;
  }

  // Automatic mode uses a shared 1000-unit coordinate system with excel-layout.js.
  function scanCanvas(c,max) {
    const s=Math.min(1,max/Math.max(c.width,c.height)),v=canvas(c.width*s,c.height*s);
    v.getContext('2d',{willReadFrequently:true}).drawImage(c,0,0,v.width,v.height);
    return v;
  }
  function findGrid(c) {
    const view=scanCanvas(c,1800),w=view.width,h=view.height;
    try {
      const pixels=view.getContext('2d').getImageData(0,0,w,h).data;
      const g=root.FoldyExcelLayout.gridPixels(pixels,w,h);
      if(!g)return null;
      if(g.x.some((x,i)=>i&&x-g.x[i-1]<6)||g.y.some((y,i)=>i&&y-g.y[i-1]<2))return null;
      return g;
    } finally {free(view)}
  }
  const hit=(box,x,y,r,b)=>box.x1>x&&box.x0<r&&box.y1>y&&box.y0<b;
  const inCell=(box,x,y,r,b)=>{
    const a=(box.x0+box.x1)/2,d=(box.y0+box.y1)/2;
    return a>=x&&a<r&&d>=y&&d<b;
  };
  function readGrid(view,grid,boxes) {
    const {x,y}=grid, ctx=view.getContext('2d'),s=Math.max(view.width,view.height)/1000;
    const rows=[];
    // Use repeated column structure to keep drawings (often misread as punctuation) separate.
    for(let j=0;j<y.length-1;j++){
      const row=[];
      for(let i=0;i<x.length-1;i++){
        const rect=[x[i],y[j],x[i+1],y[j+1]], inset=2;
        const words=boxes.filter(a=>inCell(a,...rect));
        const w=Math.max(1,Math.round((x[i+1]-x[i])*s)-inset*2);
        const h=Math.max(1,Math.round((y[j+1]-y[j])*s)-inset*2);
        const data=ctx.getImageData(Math.round(x[i]*s)+inset,Math.round(y[j]*s)+inset,w,h).data;
        let ink=0,top=h,bottom=0;
        for(let k=0;k<data.length;k+=4) if(data[k+3]>90 && Math.min(data[k],data[k+1],data[k+2])<168){
          const a=Math.floor(k/4/w); ink++;top=Math.min(top,a);bottom=Math.max(bottom,a);
        }
        const lines=root.FoldyExcelLayout.segmentRows(words);
        const value=lines.map(a=>a.segs.map(u=>u.s).join(' ')).join('\n');
        const tall=(bottom-top)>h*.58 && h>18 && ink>20;
        const native=words.some(a=>a.conf==null);
        row.push({rect,words,value,tall,native,ink,lines});
      }
      rows.push(row);
    }
    const graphic=rows[0].map((_,i)=>rows.length>2&&rows.slice(1).filter(r=>{
      const a=r[i];return a.tall&&!a.native&&(!a.value||a.value.length<6||a.words.every(b=>b.conf<60));
    }).length>=.55*(rows.length-1));
    return rows.flatMap((row,j)=>row.map((a,i)=>{
      if((a.ink>6&&!a.value)||(j>0&&graphic[i]&&a.tall&&!a.native))return [...a.rect,null,'bi'];
      const font=clamp(a.lines[0]?.h||12,5,28);
      return [...a.rect,a.value,'b'+font.toFixed(1)];
    }));
  }

  // Separate non-text areas by a low-resolution connected component pass.
  // Work on a bounded proxy only; the final crops always use source pixels.
  function pictures(view,clear,width,height) {
    const w=view.width,h=view.height,ctx=view.getContext('2d'),scale=Math.max(w,h)/1000;
    for(const [x,y,r,b] of clear)ctx.clearRect(x*scale,y*scale,(r-x)*scale,(b-y)*scale);
    const d=ctx.getImageData(0,0,w,h).data,step=5,nx=Math.ceil(w/step),ny=Math.ceil(h/step);
    const occ=new Uint16Array(nx*ny);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(y*w+x);
      if(d[i+3]>90&&Math.min(d[i],d[i+1],d[i+2])<198)occ[Math.floor(y/step)*nx+Math.floor(x/step)]++;
    }
    const result=[];
    for(let a=0;a<occ.length;a++)if(occ[a]){
      const todo=[a];let size=occ[a],l=nx,t=ny,r=0,b=0;
      occ[a]=0;
      for(let j=0;j<todo.length;j++){
        const x=todo[j]%nx,y=Math.floor(todo[j]/nx);
        l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
        for(let u=Math.max(0,y-2);u<=Math.min(ny-1,y+2);u++)
          for(let v=Math.max(0,x-2);v<=Math.min(nx-1,x+2);v++){
            const k=u*nx+v;
            if(occ[k]){size+=occ[k];occ[k]=0;todo.push(k)}
          }
      }
      if(size<16||((r-l)<2&&(b-t)<2))continue;
      const rect=[Math.max(0,(l*step-1)/scale),Math.max(0,(t*step-1)/scale),
        Math.min(width,(r*step+1)/scale),Math.min(height,(b*step+1)/scale)];
      if(rect[2]-rect[0]>2 && rect[3]-rect[1]>2)result.push(rect);
    }
    const groups=[];
    for(const g of result.sort((a,b)=>(b[2]-b[0])*(b[3]-b[1])-(a[2]-a[0])*(a[3]-a[1]))){
      if(!groups.some(([x,y,r,b])=>g[0]>=x&&g[1]>=y&&g[2]<=r&&g[3]<=b))groups.push(g);
    }
    if(groups.length>180)groups.splice(0,groups.length,[0,0,width,height]);
    return groups.map(([x,y,r,b])=>[x,y,r,b,null,'img',clear.filter(([l,t,u,v])=>l<r&&t<b&&u>x&&v>y)]);
  }
  async function detectPage(c,p,ctx) {
    const {recognize,tr,ocr,onNotice,pdfAPI}=ctx,L=root.FoldyExcelLayout;
    const scale=1000/Math.max(c.width,c.height),width=c.width*scale,height=c.height*scale;
    const grid=findGrid(c),items=[],erase=[];
    let boxes=[];
    if(p){
      const text=await p.getTextContent();
      boxes=L.nativeBoxes(text.items,p.getViewport({scale:1}),pdfAPI.Util)
        .filter(v=>!v.rotated&&!/[\uFFFD\u0000-\u0008\u000E-\u001F\u0080-\u009F]/.test(v.s));
    }
    if(!ctx.unavailable&&ocr!=='off'&&(ocr==='always'||L.needsOCR(boxes))){
      let scan=c;
      try {
        if(grid){
          scan=scanCanvas(c,3000);
          const g=scan.getContext('2d'),s=Math.max(scan.width,scan.height)/1000;
          g.fillStyle='#fff';
          for(const x of grid.x)g.fillRect((x-1)*s,(grid.y[0]-1)*s,2*s,(grid.y.at(-1)-grid.y[0]+2)*s);
          for(const y of grid.y)g.fillRect((grid.x[0]-1)*s,(y-1)*s,(grid.x.at(-1)-grid.x[0]+2)*s,2*s);
        }
        const result=await recognize(scan,grid?'6':'11');
        const found=L.ocrBoxes(result,scan.width,scan.height)
          .filter(v=>v.conf>=40&&/[\p{L}\p{N}]/u.test(v.s));
        // Prefer selectable PDF labels when both methods find the same area.
        boxes=boxes.concat(found.filter(a=>!boxes.some(n=>hit(n,a.x0,a.y0,a.x1,a.y1))));
        if(found.length)onNotice(tr('OCR kullanılan alanlardaki sayıları ve metinleri kontrol edin.',
          'Review numbers and text in areas read by OCR.'));
      }catch{
        ctx.unavailable=true;
        onNotice(tr('OCR kullanılamadı. Okunamayan bölgeler görsel olarak aktarıldı.',
          'OCR unavailable. Unread areas were retained as pictures.'));
      }finally{if(scan!==c)free(scan)}
    }
    const view=scanCanvas(c,1200);
    try {
      if(grid){
        const rect=[grid.x[0],grid.y[0],grid.x.at(-1),grid.y.at(-1)];
        items.push(...readGrid(view,grid,boxes));
        boxes=boxes.filter(a=>!inCell(a,...rect));
        erase.push([rect[0]-1.4,rect[1]-1.4,rect[2]+1.4,rect[3]+1.4]);
      }
      const lines=L.segmentRows(boxes), unit=width/COLUMNS;
      for(let j=0;j<lines.length;j++){
        const {segs,y,h}=lines[j], close=lines[j-1],next=lines[j+1];
        const t=Math.max(0,y-h*.78,close?(close.y+y)/2:0);
        const b=Math.min(height,y+h*.78,next?(next.y+y)/2:height);
        // Group runs that map to the same Excel column rather than dropping text.
        const runs=[];
        for(const s of segs){
          const prev=runs.at(-1);
          if(prev&&Math.round(s.x0/unit)<=Math.round(prev.x0/unit)){
            prev.s+=' '+s.s;prev.x1=Math.max(prev.x1,s.x1);
          }else runs.push({...s});
        }
        for(let i=0;i<runs.length;i++){
          const f=runs[i];
          const left=clamp(Math.round(f.x0/unit),0,COLUMNS-1);
          const right=clamp(Math.ceil((f.x1+h*.65)/unit),left+1,COLUMNS);
          const edge=runs[i+1]?Math.min(right,Math.round(runs[i+1].x0/unit)):right;
          if(edge<=left||b-t<1)continue;
          if(grid&&t<grid.y.at(-1)&&b>grid.y[0]&&left*unit<grid.x.at(-1)&&edge*unit>grid.x[0])continue;
          items.push([left*unit,t,edge*unit,b,f.s,'left'+clamp(h*(f.conf==null?1:1.15),4,64).toFixed(1)]);
          erase.push([f.x0-1,Math.min(t,f.y0-1),f.x1+1,Math.max(b,f.y1+1)]);
        }
      }
      const art=pictures(view,erase,width,height);
      items.push(...art);
      if(!items.some(i=>i[4])){
        if(!items.length)items.push([0,0,width,height,null,'img']);
        onNotice(tr('Bazı sayfalarda metin ayrılamadı. Bu alanlar görsel olarak korundu.',
          'Some pages had no extractable text. Their content was retained as pictures.'));
      }
      return {width,height,items,auto:true};
    }finally{free(view)}
  }

  root.FoldyExcelStack={convert};
})(window);
