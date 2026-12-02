/* ================= Core Setting > Organization > Import from Excel =================
   One Excel file makes the whole organization structure: Functions, Departments, Branches, Divisions, Sub-divisions and Designations,
   with their links. Everything is checked first and shown as a preview; nothing is saved until Import is pressed.
   After the import, the designations in the system can be downloaded as a Word file (for the client to fill the JD and JS),
   as one Word file for each designation (ZIP), and as an Excel list. */
(function(){
const OI={res:null,file:'',busy:false,done:null};window.OI=OI;
const pid=x=>(x&&typeof x==='object')?x.id:x;
const norm=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
const key=s=>norm(s).toLowerCase();
const lst=s=>norm(s).split(/[,;\n]/).map(norm).filter(Boolean);
const LEVELS=Array.from({length:12},(_,i)=>'L'+(i+1));
const jszLib=()=>window.JSZip?Promise.resolve():ltLoad('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
/* the six sheets: the name of the sheet, the data key, and the columns (heading, field, required) */
const SHEETS=[
 {k:'functions',sn:'1 Functions',names:['functions','function'],cols:[['Function name *','name',1]]},
 {k:'depts',sn:'2 Departments',names:['departments','department'],cols:[['Department name *','name',1],['Function(s) *','funcs',1],['Head (optional)','head',0]]},
 {k:'branches',sn:'3 Branches',names:['branches','branch'],cols:[['Branch name *','name',1],['Department(s) *','depts',1],['State *','state',1],['District *','district',1],['City *','city',1],['PIN','pin',0],['Address','line',0]]},
 {k:'divisions',sn:'4 Divisions',names:['divisions','division'],cols:[['Division name *','name',1],['Branch(es) *','branches',1],['Department(s) *','depts',1]]},
 {k:'subdivs',sn:'5 Sub-divisions',names:['sub-divisions','subdivisions','sub divisions','sub-division'],cols:[['Sub-division name *','name',1],['Division(s) *','divs',1]]},
 {k:'desigs',sn:'6 Designations',names:['designations','designation'],cols:[['Designation name *','name',1],['Career level *','level',1],['Function(s) *','funcs',1],['Division(s) *','divs',1],['Sub-division(s) (optional)','subs',0]]}];
const sheetKey=n=>{const x=key(n).replace(/^\d+\s*/,'');const s=SHEETS.find(s=>s.names.includes(x));return s?s.k:null};
/* a heading of the file to the field it means */
const FIELD=h=>{const x=key(h).replace(/\*/g,'').replace(/\(optional\)/g,'').trim();
 if(/name/.test(x))return 'name';if(/sub.?division/.test(x))return 'subs';if(/division/.test(x))return 'divs';if(/function/.test(x))return 'funcs';if(/department/.test(x))return 'depts';if(/branch/.test(x))return 'branches';
 if(/level/.test(x))return 'level';if(/head/.test(x))return 'head';if(/state/.test(x))return 'state';if(/district/.test(x))return 'district';if(/city/.test(x))return 'city';if(/pin/.test(x))return 'pin';if(/address|line/.test(x))return 'line';return null};
const ST_NM={functions:['Functions','फ़ंक्शन'],depts:['Departments','विभाग'],branches:['Branches','ब्रांच'],divisions:['Divisions','डिवीज़न'],subdivs:['Sub-divisions','सब-डिवीज़न'],desigs:['Designations','पद']};

/* ---------- the template ---------- */
function downloadTemplate(){xlsxLib().then(()=>{
  const wb=XLSX.utils.book_new();
  const rd=[['Mirror-HR: Organization structure import'],[''],
   ['Fill sheets 1 to 6 from left to right: 1 Functions, 2 Departments, 3 Branches, 4 Divisions, 5 Sub-divisions, 6 Designations.'],
   ['Each sheet names its parent BY NAME (a Department names its Function). Write the name exactly as in the earlier sheet. A wrong spelling is shown as an error.'],
   ['An item with more than one parent: write the names with a comma, for example  Head Office, Surat Store.'],
   ['Branch: State, District and City must be written as in the sheet "Location list" (the Location masters of Core Setting).'],
   ['Career level: L1 to L12 (L1 is the highest).'],
   ['Codes (FN001, DP001, BR001 ...) are made by the system from Code series. Do not type them.'],
   ['Do not change the sheet names or the headings. Start from the second row. Leave no sample rows in the sheets.'],
   ['Upload the file in Core Setting > Organization > Import from Excel. It is checked first and shown as a preview. Nothing is saved until you press Import.'],[''],
   ['Example'],['1 Functions','Sales'],['2 Departments','Retail Sales  |  Function: Sales'],['3 Branches','Surat Store  |  Department: Retail Sales  |  State: Gujarat  |  District: Surat  |  City: Surat'],['4 Divisions','Sarees  |  Branch: Surat Store  |  Department: Retail Sales'],['5 Sub-divisions','General  |  Division: Sarees'],['6 Designations','Store Manager  |  L5  |  Function: Sales  |  Division: Sarees']];
  const w0=XLSX.utils.aoa_to_sheet(rd);w0['!cols']=[{wch:120},{wch:60}];XLSX.utils.book_append_sheet(wb,w0,'Read me');
  SHEETS.forEach(s=>{const ws=XLSX.utils.aoa_to_sheet([s.cols.map(c=>c[0])]);ws['!cols']=s.cols.map(c=>({wch:Math.max(18,c[0].length+4)}));XLSX.utils.book_append_sheet(wb,ws,s.sn)});
  /* the Location masters, so the spelling can be copied */
  const loc=[['State','District','City']];try{LOC.s.filter(x=>x.active).sort((a,b)=>a.name.localeCompare(b.name)).forEach(s=>LOC.d.filter(d=>d.active&&d.p===s.id).sort((a,b)=>a.name.localeCompare(b.name)).forEach(d=>{const cs=LOC.y.filter(y=>y.active&&y.p===d.id);(cs.length?cs:[{name:''}]).forEach(c=>loc.push([s.name,d.name,c.name]))}))}catch(e){}
  const wl=XLSX.utils.aoa_to_sheet(loc);wl['!cols']=[{wch:26},{wch:30},{wch:30}];XLSX.utils.book_append_sheet(wb,wl,'Location list');
  XLSX.writeFile(wb,'Mirror-HR_Org_Structure_Import_Template.xlsx');audit('Org Master','Template downloaded','Import from Excel','')}).catch(()=>toast(L('The Excel library could not load. Check the internet.','Excel लाइब्रेरी लोड नहीं हुई। इंटरनेट जाँचें।')))}

/* ---------- reading and checking the file ---------- */
function readSheets(wb){const out={};const bad=[];
  wb.SheetNames.forEach(n=>{const k=sheetKey(n);if(!k)return;const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:'',raw:false});
   let h=rows.findIndex(r=>r.some(c=>FIELD(c)==='name'));if(h<0){bad.push(n);return}
   const map=rows[h].map(c=>FIELD(c));const data=[];
   for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r.some(c=>norm(c)))continue;const o={_row:i+1};map.forEach((f,ci)=>{if(f&&o[f]===undefined)o[f]=norm(r[ci])});data.push(o)}
   out[k]={data,map}});
  return {out,bad}}
function check(wb){
  const {out,bad}=readSheets(wb), errs=[], skips=[], plan={}, tmp={n:-1};
  SHEETS.forEach(s=>plan[s.k]=[]);
  const err=(sheet,row,msg,fix)=>errs.push({sheet,row,msg,fix:fix||''}), skip=(sheet,row,msg)=>skips.push({sheet,row,msg});
  SHEETS.forEach(s=>{if(!out[s.k]&&!bad.includes(s.sn))return});
  const missing=SHEETS.filter(s=>!out[s.k]).map(s=>s.sn);
  if(missing.length&&missing.length===SHEETS.length)err('File',0,L('No sheet of the template was found.','टेम्पलेट की कोई शीट नहीं मिली।'),L('Use the template from this screen and keep the sheet names.','इसी स्क्रीन का टेम्पलेट इस्तेमाल करें और शीट के नाम न बदलें।'));
  const nm=k=>ST_NM[k][0];
  /* every parent can be an item that exists already or one made by this file; a made one has a negative temporary id */
  const pool={};SHEETS.forEach(s=>{pool[s.k]=DATA[s.k].filter(x=>!x.off).map(x=>({id:x.id,name:x.name,parents:x.parents||[],ex:true}))});
  const find=(k,name)=>pool[k].filter(x=>key(x.name)===key(name));
  const reqCols=s=>s.cols.filter(c=>c[2]).map(c=>c[1]);
  const seen={};
  const need=(s,r)=>{let ok=true;reqCols(s).forEach(f=>{if(!norm(r[f])){ok=false;err(s.sn,r._row,L('"'+s.cols.find(c=>c[1]===f)[0].replace(/\s*\*/,'')+'" is empty','"'+s.cols.find(c=>c[1]===f)[0].replace(/\s*\*/,'')+'" ख़ाली है'),L('Fill it','इसे भरें'))}});return ok};
  const resolve=(s,r,field,pk,label)=>{const ids=[];let ok=true;lst(r[field]).forEach(n=>{const f=find(pk,n);if(!f.length){ok=false;err(s.sn,r._row,L(label+' "'+n+'" was not found','"'+n+'" '+label+' में नहीं मिला'),L('Write it exactly as in sheet '+SHEETS.find(x=>x.k===pk).sn+', or add it there','इसे वैसे ही लिखें जैसे शीट '+SHEETS.find(x=>x.k===pk).sn+' में है, या वहाँ जोड़ें'))}else f.forEach(x=>{if(!ids.includes(x))ids.push(x)})});return ok?ids:null};
  const dupFile=(s,r,extra)=>{const kk=s.k+'|'+key(r.name)+(extra||'');if(seen[kk]){err(s.sn,r._row,L('"'+r.name+'" is written twice in this file (row '+seen[kk]+')','"'+r.name+'" इस फ़ाइल में दो बार है (पंक्ति '+seen[kk]+')'),L('Keep one row','एक पंक्ति रखें'));return true}seen[kk]=r._row;return false};
  const add=(k,rec)=>{rec.id=tmp.n--;rec.ex=false;pool[k].push(rec);plan[k].push(rec);return rec};
  /* 1 Functions */
  ((out.functions||{}).data||[]).forEach(r=>{const s=SHEETS[0];if(!need(s,r))return;if(dupFile(s,r))return;if(find('functions',r.name).length)return skip(s.sn,r._row,L('"'+r.name+'" already exists','"'+r.name+'" पहले से है'));add('functions',{name:r.name,parents:[]})});
  /* 2 Departments */
  ((out.depts||{}).data||[]).forEach(r=>{const s=SHEETS[1];if(!need(s,r))return;if(dupFile(s,r))return;const fn=resolve(s,r,'funcs','functions',L('Function','Function'));if(!fn)return;
    if(find('depts',r.name).length)return skip(s.sn,r._row,L('"'+r.name+'" already exists','"'+r.name+'" पहले से है'));add('depts',{name:r.name,head:r.head||'',parents:fn,_fn:fn})});
  /* 3 Branches */
  ((out.branches||{}).data||[]).forEach(r=>{const s=SHEETS[2];if(!need(s,r))return;if(dupFile(s,r))return;const dp=resolve(s,r,'depts','depts',L('Department','Department'));let ok=!!dp;
    const st=LOC.s.find(x=>x.active&&key(x.name)===key(r.state)), di=st&&LOC.d.find(x=>x.active&&x.p===st.id&&key(x.name)===key(r.district)), ci=di&&LOC.y.find(x=>x.active&&x.p===di.id&&key(x.name)===key(r.city));
    if(!st){ok=false;err(s.sn,r._row,L('State "'+r.state+'" was not found','राज्य "'+r.state+'" नहीं मिला'),L('Copy it from the sheet "Location list"','शीट "Location list" से कॉपी करें'))}
    else if(!di){ok=false;err(s.sn,r._row,L('District "'+r.district+'" was not found in '+st.name,'ज़िला "'+r.district+'" '+st.name+' में नहीं मिला'),L('Copy it from the sheet "Location list"','शीट "Location list" से कॉपी करें'))}
    else if(!ci){ok=false;err(s.sn,r._row,L('City "'+r.city+'" was not found in '+di.name,'शहर "'+r.city+'" '+di.name+' में नहीं मिला'),L('Copy it from the sheet "Location list"','शीट "Location list" से कॉपी करें'))}
    if(r.pin&&!/^\d{6}$/.test(r.pin)){ok=false;err(s.sn,r._row,L('PIN "'+r.pin+'" must be 6 digits','PIN "'+r.pin+'" 6 अंक का होना चाहिए'),L('Write 6 digits','6 अंक लिखें'))}
    if(!ok)return;if(find('branches',r.name).length)return skip(s.sn,r._row,L('"'+r.name+'" already exists','"'+r.name+'" पहले से है'));
    add('branches',{name:r.name,line:r.line||'',pin:r.pin||'',ls:st.id,ld:di.id,ly:ci.id,parents:dp})});
  /* 4 Divisions */
  ((out.divisions||{}).data||[]).forEach(r=>{const s=SHEETS[3];if(!need(s,r))return;if(dupFile(s,r))return;const br=resolve(s,r,'branches','branches',L('Branch','Branch')), dp=resolve(s,r,'depts','depts',L('Department','Department'));if(!br||!dp)return;
    if(find('divisions',r.name).length)return skip(s.sn,r._row,L('"'+r.name+'" already exists','"'+r.name+'" पहले से है'));add('divisions',{name:r.name,parents:br,depts:dp})});
  /* a new division gets the sub-division General, as when it is added by hand */
  plan.divisions.forEach(d=>{const g=pool.subdivs.find(x=>key(x.name)==='general');if(g){if(!g.parents.map(pid).includes(d.id)){g.parents=[...g.parents,d];if(g.ex)g._addParents=[...(g._addParents||[]),d]}if(!plan.subdivs.includes(g))plan.subdivs.push(g)}else add('subdivs',{name:'General',parents:[d],_auto:true})});
  /* 5 Sub-divisions */
  ((out.subdivs||{}).data||[]).forEach(r=>{const s=SHEETS[4];if(!need(s,r))return;const dv=resolve(s,r,'divs','divisions',L('Division','Division'));if(!dv)return;
    const same=pool.subdivs.find(x=>key(x.name)===key(r.name));
    if(same){const miss=dv.filter(d=>!same.parents.map(pid).includes(d.id));if(!miss.length)return skip(s.sn,r._row,L('"'+r.name+'" already exists','"'+r.name+'" पहले से है'));
      same.parents=[...same.parents,...miss];if(same.ex)same._addParents=[...(same._addParents||[]),...miss];if(!plan.subdivs.includes(same))plan.subdivs.push(same);return}
    add('subdivs',{name:r.name,parents:dv})});
  /* 6 Designations */
  ((out.desigs||{}).data||[]).forEach(r=>{const s=SHEETS[5];if(!need(s,r))return;if(dupFile(s,r))return;let ok=true;const lv=norm(r.level).toUpperCase();
    if(!LEVELS.includes(lv)){ok=false;err(s.sn,r._row,L('Career level "'+r.level+'" is not valid','करियर लेवल "'+r.level+'" सही नहीं है'),L('Use L1 to L12','L1 से L12 में से लिखें'))}
    const fn=resolve(s,r,'funcs','functions',L('Function','Function')), dv=resolve(s,r,'divs','divisions',L('Division','Division'));let sb=[];
    if(fn&&dv&&norm(r.subs)){lst(r.subs).forEach(n=>{const f=pool.subdivs.filter(x=>key(x.name)===key(n)&&x.parents.some(p=>dv.some(q=>q.id===pid(p))));if(!f.length){ok=false;err(s.sn,r._row,L('Sub-division "'+n+'" was not found under those divisions','सब-डिवीज़न "'+n+'" उन डिवीज़न के नीचे नहीं मिला'),L('Write the name as in sheet 5, under the same divisions','नाम शीट 5 जैसा लिखें, उन्हीं डिवीज़न के नीचे'))}else f.forEach(x=>{if(!sb.includes(x))sb.push(x)})})}
    if(!ok||!fn||!dv)return;if(find('desigs',r.name).length)return skip(s.sn,r._row,L('"'+r.name+'" already exists','"'+r.name+'" पहले से है'));
    add('desigs',{name:r.name,level:lv,funcs:fn,divs:dv,parents:sb})});
  const counts={};SHEETS.forEach(s=>counts[s.k]=plan[s.k].filter(x=>!x.ex&&x.id<0).length);
  return {plan,errs,skips,counts,missing}}

/* ---------- making the items ---------- */
function commit(res){
  const real={};/* temporary id -> real id, one kind after the other so the parents are known */
  const ref=a=>(a||[]).map(x=>typeof x==='object'?(x.id<0?real[x.id]:x.id):x);
  const made={};let total=0;
  SHEETS.forEach(s=>{made[s.k]=0;res.plan[s.k].forEach(rec=>{
    if(rec.id>=0){/* an existing sub-division that got more divisions */if(s.k==='subdivs'&&rec._addParents){const ex=DATA.subdivs.find(x=>x.id===rec.id);if(ex)ex.parents=[...new Set([...(ex.parents||[]),...ref(rec._addParents)])]}return}
    const nid=Math.max(0,...DATA[s.k].map(x=>+x.id||0))+1;real[rec.id]=nid;
    const o={id:nid,code:orgCodeNext(s.k),name:rec.name};
    if(s.k==='depts'){o.head=rec.head||'';o.parents=ref(rec.parents)}
    else if(s.k==='branches'){Object.assign(o,{line:rec.line,pin:rec.pin,ls:rec.ls,ld:rec.ld,ly:rec.ly,city:'',state:'',zone:'',parents:ref(rec.parents)})}
    else if(s.k==='divisions'){o.parents=ref(rec.parents);o.depts=ref(rec.depts)}
    else if(s.k==='subdivs'){o.parents=ref(rec.parents)}
    else if(s.k==='desigs'){o.level=rec.level;o.funcs=ref(rec.funcs);o.divs=ref(rec.divs);o.parents=ref(rec.parents)}
    else o.parents=[];
    DATA[s.k].push(o);made[s.k]++;total++})});
  /* parents that pointed at an item made later in the same pass (the General sub-division of a new division) */
  DATA.subdivs.forEach(x=>{x.parents=(x.parents||[]).map(p=>p<0?real[p]:p).filter(p=>p!=null)});
  try{branchSync()}catch(e){}
  audit('Org Master','Import from Excel',OI.file||'Excel',SHEETS.map(s=>nm(s.k)+': '+made[s.k]).join(', ')+'  (codes made by the system)');
  return made}
const nm=k=>ST_NM[k][0];

/* ---------- the files for the designations ---------- */
const dgRows=()=>DATA.desigs.filter(d=>!d.off).map(d=>{const fn=(d.funcs||[]).map(i=>nameOf('functions',i)).filter(Boolean).join(', ');
  const dvs=(d.divs||[]).map(i=>{const subs=(d.parents||[]).filter(p=>{const z=DATA.subdivs.find(x=>x.id===p);return z&&(z.parents||[]).includes(i)}).map(p=>nameOf('subdivs',p));return nameOf('divisions',i)+(subs.length?' ('+subs.join(', ')+')':'')}).filter(Boolean).join(', ');
  return {id:d.id,code:d.code||'',name:d.name,level:d.level||'',fn,dv:dvs,jd:(typeof jdOk==='function'&&jdOk(d.id))}});
const nameOf=(k,id)=>{const x=DATA[k].find(y=>y.id===id);return x?x.name:''};
const FIELDS=[['Purpose of the role *',0],['Key responsibilities * (one on each line)',0],['Reports to',0],['Working conditions',0],['Minimum education',1],['Course or stream',1],['Experience',1],['Skills',1],['Certificates or licences',1],['Anything else',1]];
/* a small Word (.docx) writer */
const X=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const run=(t,o={})=>`<w:r><w:rPr>${o.b?'<w:b/>':''}${o.c?`<w:color w:val="${o.c}"/>`:''}<w:sz w:val="${o.s||21}"/></w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
const para=(t,o={})=>`<w:p><w:pPr><w:spacing w:after="${o.after==null?100:o.after}"/>${o.bullet?'<w:ind w:left="360" w:hanging="220"/>':''}</w:pPr>${o.bullet?run('•  ',o):''}${run(t,o)}</w:p>`;
const brk='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
const cell=(t,w,o={})=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span?`<w:gridSpan w:val="${o.span}"/>`:''}${o.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>`:''}</w:tcPr><w:p><w:pPr><w:spacing w:after="${o.h?400:40}"/></w:pPr>${run(t,o)}</w:p></w:tc>`;
const tbl=(rows,grid)=>`<w:tbl><w:tblPr><w:tblW w:w="${grid.reduce((a,b)=>a+b,0)}" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(b=>`<w:${b} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${grid.map(g=>`<w:gridCol w:w="${g}"/>`).join('')}</w:tblGrid>${rows.map(r=>`<w:tr>${r}</w:tr>`).join('')}</w:tbl>`;
const company=()=>{try{return (CO&&CO.name)||''}catch(e){return ''}};
const desigPage=r=>para(r.name,{b:1,s:32,c:'0B3D37',after:60})+para(`Code ${r.code}  ·  Level ${r.level}  ·  Function: ${r.fn}  ·  Division: ${r.dv}`,{c:'666666',s:19,after:160})+
  tbl([cell('JOB DESCRIPTION (JD)',9500,{span:2,b:1,fill:'EAF5F2'}),...FIELDS.flatMap(([f,js],i)=>[...(i===4?[cell('JOB SPECIFICATION (JS)',9500,{span:2,b:1,fill:'EAF5F2'})]:[]),cell(f,3400,{fill:'F3F7F6'})+cell('',6100,{h:1})])],[3400,6100]);
const wrapDoc=body=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000"/></w:sectPr></w:body></w:document>`;
async function docxBlob(body){await jszLib();const z=new JSZip();
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml',wrapDoc(body));return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)};
const safe=s=>String(s).replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40)||'file';
const intro=(n)=>para('Job Description (JD) and Job Specification (JS)',{b:1,s:40,c:'0B3D37',after:80})+para(`Requirement from: ${company()||'your company'}  ·  Prepared by Mirror-HR  ·  Date: ${typeof fmtY==='function'?fmtY(TODAY_S):TODAY_S}`,{c:'666666',s:19,after:200})+
  para('The organization structure of your company is now set up in Mirror-HR. For each designation below, please fill the JD (what the person does) and the JS (what the person must have). A published JD and JS is needed before a vacancy can be opened for that designation, and every employee of the designation is asked to read and accept it.')+
  para('How to fill',{b:1,after:40})+['Fill only the empty boxes. Do not change the designation name or the code.','Write one responsibility on each line.','If a designation is not needed, write NOT NEEDED against it.','Send the file back to your Mirror-HR contact when it is complete.'].map(t=>para(t,{bullet:1,after:30})).join('')+para(`Designations to fill: ${n}`,{b:1,after:80});
async function downloadWord(){const rows=dgRows();if(!rows.length)return toast(L('There is no designation yet.','अभी कोई पद नहीं है।'));
  try{const list=tbl([['Code','Designation','Level','Function','Division'].map((h,i)=>cell(h,[1100,2600,800,2300,2700][i],{b:1,fill:'0B3D37',c:'FFFFFF'})).join(''),...rows.map(r=>[r.code,r.name,r.level,r.fn,r.dv].map((t,i)=>cell(t,[1100,2600,800,2300,2700][i])).join(''))],[1100,2600,800,2300,2700]);
    const body=intro(rows.length)+list+rows.map(r=>brk+desigPage(r)).join('');
    save(await docxBlob(body),'JD_JS_Requirement_'+safe(company())+'.docx');audit('Org Master','JD & JS requirement file','Word',rows.length+' designations')}catch(e){toast(L('The Word file could not be made. Check the internet.','Word फ़ाइल नहीं बनी। इंटरनेट जाँचें।'))}}
async function downloadZip(){const rows=dgRows();if(!rows.length)return toast(L('There is no designation yet.','अभी कोई पद नहीं है।'));
  try{await jszLib();const z=new JSZip();for(const r of rows){const b=await docxBlob(para('Job Description (JD) and Job Specification (JS)',{b:1,s:36,c:'0B3D37',after:60})+para(`${company()||''}  ·  Mirror-HR`,{c:'666666',s:19,after:160})+desigPage(r));z.file(r.code+'_'+safe(r.name)+'.docx',b)}
    save(await z.generateAsync({type:'blob'}),'JD_JS_One_file_per_designation_'+safe(company())+'.zip');audit('Org Master','JD & JS requirement files','ZIP',rows.length+' files')}catch(e){toast(L('The files could not be made. Check the internet.','फ़ाइलें नहीं बनीं। इंटरनेट जाँचें।'))}}
function downloadList(){xlsxLib().then(()=>{const rows=dgRows();const ws=XLSX.utils.aoa_to_sheet([['Code','Designation','Level','Function','Division','JD & JS published'],...rows.map(r=>[r.code,r.name,r.level,r.fn,r.dv,r.jd?'Yes':'No'])]);ws['!cols']=[{wch:10},{wch:30},{wch:8},{wch:26},{wch:36},{wch:16}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Designations');XLSX.writeFile(wb,'Designation_list.xlsx')})}

/* ---------- the screen ---------- */
const E=()=>can('settings','A')&&can('settings','E');
window.orgImpTab=function(){const res=OI.res, nd=DATA.desigs.filter(d=>!d.off).length, npub=dgRows().filter(r=>r.jd).length;
  const steps=`<div class="row" style="display:flex;gap:12px;flex-wrap:wrap">
   <div class="card" style="flex:1;min-width:230px"><div><span class="pill p-teal">1</span> <b>${L('Download the template','टेम्पलेट डाउनलोड करें')}</b></div><p style="color:var(--muted);font-size:13px">${L('An Excel file with one sheet for each level, a Read me sheet and the list of locations.','हर स्तर की एक शीट, Read me शीट और लोकेशन की सूची वाली Excel फ़ाइल।')}</p><button class="btn btn-p" data-oidl>⬇ ${L('Download Excel template','Excel टेम्पलेट डाउनलोड')}</button></div>
   <div class="card" style="flex:1;min-width:230px"><div><span class="pill p-teal">2</span> <b>${L('Fill it','इसे भरें')}</b></div><p style="color:var(--muted);font-size:13px">${L('Fill sheets 1 to 6 from left to right. Each sheet names its parent by name (a Department names its Function). A wrong spelling is shown as an error.','शीट 1 से 6 बाएँ से दाएँ भरें। हर शीट अपने पैरेंट का नाम लिखती है (Department अपना Function लिखता है)। गलत स्पेलिंग पर एरर आता है।')}</p></div>
   <div class="card" style="flex:1;min-width:230px"><div><span class="pill p-teal">3</span> <b>${L('Upload and check','अपलोड करें और जाँचें')}</b></div><p style="color:var(--muted);font-size:13px">${L('Everything is checked first and shown as a preview. Nothing is saved until you press Import.','पहले सब कुछ जाँचा जाता है और प्रीव्यू दिखता है। Import दबाने तक कुछ सेव नहीं होता।')}</p>${E()?`<label class="btn btn-p" style="display:inline-block;cursor:pointer;margin:0">⬆ ${L('Upload filled file','भरी हुई फ़ाइल अपलोड करें')}<input type="file" accept=".xlsx,.xls" data-oifile style="display:none"></label>`:`<small style="color:var(--muted)">${L('Only Admin or HR can upload.','सिर्फ़ Admin या HR अपलोड कर सकता है।')}</small>`}</div></div>
   <p style="color:var(--muted);font-size:13px;margin:10px 0">${L('Items that exist already are not changed or doubled: an item with the same name is skipped.','जो आइटम पहले से हैं वे बदलते या दोगुने नहीं होते: वही नाम हो तो छोड़ दिया जाता है।')}</p>`;
  let result='';
  if(OI.done){const m=OI.done;result=`<div class="card" style="border-left:4px solid var(--ok,#15803d);margin:12px 0"><h3 style="margin:0 0 4px;color:var(--ok,#15803d)">✔ ${L('Organization structure created','ऑर्गनाइज़ेशन स्ट्रक्चर बन गया')}</h3><div style="font-size:13px;color:var(--muted)">${SHEETS.map(s=>`${m[s.k]} ${L(...ST_NM[s.k])}`).join(', ')}. ${L('Codes were made by the system. Written to the Audit log.','कोड सिस्टम ने बनाए। Audit log में लिखा गया।')}</div></div>`}
  if(res){const bl=res.errs.length;result+=`<div class="card" style="margin:12px 0"><h3 style="margin:0 0 4px">${L('Check result','जाँच का नतीजा')}: ${esc(OI.file)}</h3><div style="font-size:13px;color:var(--muted);margin-bottom:10px">${bl?L('Correct the errors in the file and upload it again.','फ़ाइल में गलतियाँ ठीक करके दोबारा अपलोड करें।'):L('Everything is correct. Press Import to make these items.','सब कुछ सही है। ये आइटम बनाने के लिए Import दबाएँ।')}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">${SHEETS.map(s=>`<div class="card" style="margin:0;min-width:110px;text-align:center"><b style="font-size:22px">${res.counts[s.k]}</b><div style="font-size:12px;color:var(--muted)">${L(...ST_NM[s.k])}</div></div>`).join('')}</div>
    ${bl||res.skips.length?`<div class="card tw" style="margin:0"><table class="tbl"><thead><tr><th>${L('Sheet','शीट')}</th><th>${L('Row','पंक्ति')}</th><th>${L('Problem','समस्या')}</th><th>${L('What to do','क्या करें')}</th></tr></thead><tbody>${res.errs.slice(0,200).map(e=>`<tr><td>${esc(e.sheet)}</td><td>${e.row||''}</td><td><span class="pill p-bad">${L('Error','एरर')}</span> ${esc(e.msg)}</td><td>${esc(e.fix)}</td></tr>`).join('')}${res.skips.slice(0,200).map(e=>`<tr><td>${esc(e.sheet)}</td><td>${e.row||''}</td><td><span class="pill p-warn">${L('Skipped','छोड़ा')}</span> ${esc(e.msg)}</td><td>${L('Nothing to do','कुछ नहीं करना')}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">${E()?`<label class="btn btn-o" style="cursor:pointer;margin:0">${L('Upload a corrected file','सुधरी फ़ाइल अपलोड करें')}<input type="file" accept=".xlsx,.xls" data-oifile style="display:none"></label>`:''}<button class="btn btn-p" data-oigo ${bl||!E()||!Object.values(res.counts).some(n=>n)?'disabled':''}>${bl?L('Import (blocked: '+bl+' errors)','Import (रुका: '+bl+' एरर)'):L('Import','Import')}</button></div></div>`}
  const files=`<div class="card" style="margin:12px 0"><h3 style="margin:0 0 4px">${L('JD & JS of the designations','पदों की JD और JS')}</h3><div style="font-size:13px;color:var(--muted);margin-bottom:10px">${L('A vacancy cannot open for a designation without a published JD and JS. Send the client the list of the designations in the system, and ask for the JD and JS. When the filled file comes, attach it in Designations > JD & JS of each designation.','JD और JS publish हुए बिना किसी पद की वैकेंसी नहीं खुलती। क्लाइंट को सिस्टम के पदों की सूची भेजें और JD व JS माँगें। भरी हुई फ़ाइल आने पर हर पद के JD & JS में उसे जोड़ें।')} <b>${npub} ${L('of','में से')} ${nd} ${L('have a published JD and JS','की JD और JS publish है')}</b></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-p" data-oiword ${nd?'':'disabled'}>⬇ ${L('JD & JS requirement file (Word)','JD और JS की माँग की फ़ाइल (Word)')}</button><button class="btn btn-o" data-oizip ${nd?'':'disabled'}>⬇ ${L('One Word file for each designation (ZIP)','हर पद की अलग Word फ़ाइल (ZIP)')}</button><button class="btn btn-o" data-oilist ${nd?'':'disabled'}>⬇ ${L('Designation list (Excel)','पदों की सूची (Excel)')}</button></div></div>`;
  return `<div class="card" style="margin-bottom:12px"><h3 style="margin:0 0 4px">${L('Import the whole organization structure from one Excel file','पूरा ऑर्गनाइज़ेशन स्ट्रक्चर एक Excel फ़ाइल से बनाएँ')}</h3><div style="font-size:13px;color:var(--muted)">${L('Functions, Departments, Branches, Divisions, Sub-divisions and Designations are made together, in the right order, with their links.','Functions, Departments, Branches, Divisions, Sub-divisions और Designations एक साथ, सही क्रम में और अपने लिंक के साथ बनते हैं।')}</div></div>${steps}${result}${files}`}
function onFile(inp){const f=inp.files[0];if(!f)return;OI.file=f.name;OI.done=null;
  xlsxLib().then(()=>f.arrayBuffer()).then(buf=>{const wb=XLSX.read(buf,{type:'array'});OI.res=check(wb);render()}).catch(e=>{OI.res={plan:{},errs:[{sheet:'File',row:0,msg:L('The file could not be read: ','फ़ाइल पढ़ी नहीं जा सकी: ')+((e&&e.message)||''),fix:L('Upload the .xlsx file made from the template','टेम्पलेट से बनी .xlsx फ़ाइल अपलोड करें')}],skips:[],counts:{}};render()})}
/* wiring */
try{
  if(!NEWT.orgimp)NEWT.orgimp=['Import from Excel','Excel से इम्पोर्ट'];
  const og=SGR.find(g=>g.id==='org');if(og&&!og.tabs.includes('orgimp'))og.tabs.splice(Math.max(0,og.tabs.indexOf('general'))+1,0,'orgimp');
  const _bxOI=bindExtra;bindExtra=function(){_bxOI();const m=$('#main');if(!m)return;
    m.querySelectorAll('[data-oidl]').forEach(b=>b.onclick=downloadTemplate);
    m.querySelectorAll('[data-oifile]').forEach(i=>i.onchange=()=>onFile(i));
    m.querySelectorAll('[data-oigo]').forEach(b=>b.onclick=()=>{if(!OI.res||OI.res.errs.length)return;const made=commit(OI.res);OI.done=made;OI.res=null;toast(t('saved'));render()});
    m.querySelectorAll('[data-oiword]').forEach(b=>b.onclick=downloadWord);
    m.querySelectorAll('[data-oizip]').forEach(b=>b.onclick=downloadZip);
    m.querySelectorAll('[data-oilist]').forEach(b=>b.onclick=downloadList)};
}catch(e){console.warn('org import wiring',e)}
window.OIcheck=check;window.OIcommit=commit;
})();
