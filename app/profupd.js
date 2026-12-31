/* =====================================================================================
   Employee updates the own profile and documents; HR approves.
   - My profile: every part has "Change". The change is a request (PCR); the record changes only when HR approves.
   - My documents: any number of documents in four groups. An approved document is kept in EDOC.
   - HR: Employee 360 > Requests, and the Inbox (workflow WF-026).
   Server: a request is read only by the person and HR/Admin; the files sit in the "files" bucket under PCR/ with the same rule.
   ===================================================================================== */
(function(){try{
[['DATASTORES','PCR'],['DATASTORES','EDOC'],['EMPSTORES','PCR']].forEach(([l,n])=>{const a=window[l];if(a&&!a.includes(n))a.push(n)});
const e_=s=>esc(s==null?'':String(s)), live=()=>!!(window.LIVE&&LIVE.on&&LIVE.profile);
const MAXF=6, MB5=5*1048576;
/* the kinds of request */
Object.assign(PCR_K,{contact:['Mobile, email, address','मोबाइल, ईमेल, पता'],edu:['Education','शिक्षा'],emerg:['Emergency contact','आपातकालीन संपर्क']});
Object.assign(PCR_L,{mobile:['Mobile','मोबाइल'],email:['Email','ईमेल'],edu:['Highest education','सर्वोच्च शिक्षा'],edu2:['Course or stream','कोर्स या स्ट्रीम']});
/* the document types: key, group, English, Hindi, the KYC item it proves */
const GR=[['id','Identity and bank','पहचान और बैंक'],['edu','Education','शिक्षा'],['old','Previous company','पुरानी कंपनी'],['oth','Other','अन्य']];
const DT=[['Aadhaar','id','Aadhaar card','आधार कार्ड','aadhaar'],['PAN','id','PAN card','पैन कार्ड','pan'],['Bank proof','id','Bank proof (cheque or passbook)','बैंक का प्रमाण (चेक या पासबुक)'],['Photo','id','Photo','फ़ोटो','photo'],['Address proof','id','Address proof','पते का प्रमाण'],['Driving licence','id','Driving licence','ड्राइविंग लाइसेंस'],['Passport','id','Passport','पासपोर्ट'],
 ['10th','edu','10th marksheet','10वीं की मार्कशीट'],['12th','edu','12th marksheet','12वीं की मार्कशीट'],['Diploma / ITI','edu','Diploma / ITI','डिप्लोमा / ITI'],['Degree','edu','Degree','डिग्री'],['Education certificate','edu','Other certificate','अन्य प्रमाणपत्र'],
 ['Experience letter','old','Experience letter','अनुभव पत्र'],['Relieving letter','old','Relieving letter','रिलीविंग लेटर'],['Old offer letter','old','Offer letter','ऑफ़र लेटर'],['Salary slip','old','Salary slip','सैलरी स्लिप'],
 ['Other','oth','Other','अन्य']];
const dt=k=>DT.find(x=>x[0]===k)||[k,'oth',k,k], dtN=k=>L(dt(k)[2],dt(k)[3]);
const st=s=>{const m={Approved:['p-ok','Approved','मंज़ूर'],Rejected:['p-bad','Not approved','मंज़ूर नहीं']}[s]||['p-warn','With HR','HR के पास'];return `<span class="pill ${m[0]}">${L(m[1],m[2])}</span>`};
const newest=a=>a.slice().sort((x,y)=>(+y.id||0)-(+x.id||0));
const mineOf=id=>newest(PCR.filter(x=>+x.emp===+id)), pendOf=(id,k)=>PCR.find(x=>+x.emp===+id&&x.kind===k&&x.status==='Pending Approval');
const maySee=id=>canManage()||+id===+me();
const row=(a,b,c)=>`<div class="pu-r"><div><b>${a}</b>${b?`<small>${b}</small>`:''}</div><div class="pu-a">${c}</div></div>`;
const fl=(files,src)=>(files||[]).map((f,i)=>`<a href="#" data-pufile="${src}|${i}">📄 ${files.length>1?(i+1)+'. ':''}${L('View','देखें')}</a>`).join(' ');
document.head.insertAdjacentHTML('beforeend',`<style>.pu-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}.pu-r:last-child{border-bottom:0}.pu-r>div:first-child{min-width:0;overflow-wrap:anywhere}.pu-r b{display:block;font-size:14px}.pu-r small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}.pu-a{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end;flex:none;max-width:55%}.pu-a a{font-size:13px}[data-pufile]{color:var(--teal);text-decoration:none;font-weight:600}.pu-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:14px;align-items:start}.pu-g .card{margin:0}.pu-up{display:flex;gap:8px;flex-wrap:wrap}.pu-up label{margin:0;cursor:pointer}</style>`);

/* ---------- what is asked, old and new ---------- */
const AK=p=>[p+'_line',p+'_s',p+'_d',p+'_y',p+'_pin'];
const adr=(o,p)=>p==='p'&&o.p_same?L('Same as current','मौजूदा पते जैसा'):locAddr({...o,p_same:false},p);
pcrDiff=function(r){const ln=(l,o,n)=>`<div style="font-size:13px;margin:4px 0;overflow-wrap:anywhere"><small style="color:var(--muted);display:block">${l}</small>${o?`<s style="color:var(--muted)">${o}</s> → `:''}<b>${n||'-'}</b></div>`;
 if(r.kind==='doc')return `<div style="font-size:13px"><b>${e_(dtN(r.n.type))}</b>${r.n.title?`<br>${e_(r.n.title)}`:''}</div>`;
 const n=r.n||{}, o=r.o||{}, out=[];
 /* the approver sees the new number in full, to check it with the photo */
 Object.keys(n).filter(k=>!/^[cp]_/.test(k)).forEach(k=>out.push(ln(L(...(PCR_L[k]||[k,k])),pcrShow(k,o[k])==='-'?'':k==='dob'?fmtD(o[k]):k==='edu'?e_(eduName(o[k])):pcrShow(k,o[k]),k==='dob'?fmtD(n[k]):k==='edu'?e_(eduName(n[k])):canManage()&&+r.emp!==+me()&&r.status==='Pending Approval'?e_(n[k]||'-'):pcrShow(k,n[k]))));
 if('c_line' in n)out.push(ln(L('Current address','मौजूदा पता'),e_(adr(o,'c')),e_(adr(n,'c'))));
 if('p_line' in n)out.push(ln(L('Permanent address','स्थायी पता'),e_(adr(o,'p')),e_(adr(n,'p'))));
 return out.join('')};

/* ---------- the record ---------- */
pcrSubmit=function(emp,kind,n,o,files){
 const r={id:++seq,no:sysNo('PCR',PCR.length+1),emp,kind,n,o,files:files||[],status:'Pending Approval',wfi:0,at:TODAY_S,reason:'',apprBy:'',hist:[{at:TODAY_S,by:nm_(emp),act:'Requested'}]};PCR.unshift(r);
 const ta=TAR.find(a=>a.id==='TA-19'&&a.st==='Active');
 const inst=wfStart({wf:ta&&ta.wf||'WF-026',type:'Profile Change',subject:emp,title:`${L(...PCR_K[kind])}: ${nm_(emp)}`,payload:{pcr:r.id},action:'pcr',by:emp,opener:{page:'cockpit',tab:'req'}});
 if(inst)r.wfi=inst.id; /* with no workflow set, the request waits in the HR list */
 audit('Profile change','Requested',`${r.no} ${nm_(emp)}`,L(...PCR_K[kind]));return r};
pcrApply=function(r){const e=empById(r.emp), n=r.n;if(!e)return;
 if(r.kind==='bank'){const next={holder:n.holder,bank:n.bank,acc:n.acc,ifsc:n.ifsc}, h={at:TODAY_S,by:r.apprBy,act:'Employee request approved'}, b=BANK[e.id];
  if(b){Object.assign(b,next,{ver:(b.ver||0)+1,st:'Verified',pend:null,by:nm_(r.emp),verBy:r.apprBy});(b.hist=b.hist||[]).push(h)}else BANK[e.id]={...next,ver:1,st:'Verified',by:nm_(r.emp),verBy:r.apprBy,pend:null,hist:[h]};
  Object.assign(e,{bank:n.bank,acc:n.acc,ifsc:n.ifsc})}
 else if(r.kind==='doc'){if(!EDOC.some(d=>d.pcr===r.id))EDOC.push({id:++seq,pcr:r.id,emp:r.emp,type:n.type,title:n.title,files:r.files||[],at:r.at,verBy:r.apprBy,verAt:TODAY_S});
  /* the KYC step of the onboarding is done with the same document */
  const i=dt(n.type)[4];if(i){const k=kycOf(e.id)[i], f=(r.files||[])[0];if(k&&k.st!=='Verified')Object.assign(k,{st:'Verified',doc:f?f.name:'',file:f?f.data:'',subBy:nm_(r.emp),subAt:r.at,verBy:r.apprBy,verAt:TODAY_S})}}
 else Object.assign(e,n)};
/* the workflow sends the notice; it opens the own profile, not the HR list */
pcrDone=function(r,ok,note,by){if(r.status!=='Pending Approval')return;r.apprBy=by||'';const w=r.wfi&&WFI.find(x=>x.id===r.wfi);
 if(w)w.opener={page:'profile'};else notify([r.emp],`${ok?L('Approved','मंज़ूर'):L('Not approved','मंज़ूर नहीं')}: ${L(...PCR_K[r.kind])}${note&&!ok?' ('+note+')':''}`,{page:'profile'},'PCR|'+(ok?'a':'r')+r.id);
 if(ok){r.status='Approved';pcrApply(r)}else{r.status='Rejected';r.reason=note||''}
 r.hist.push({at:TODAY_S,by,act:ok?'Approved':'Rejected',note:ok?'':note});audit('Profile change',ok?'Approved':'Rejected',`${r.no} ${nm_(r.emp)}`,ok?L(...PCR_K[r.kind]):note||'')};
/* a request decided by an approver who is not HR is put into the record when HR or Admin opens the app */
function settle(){if(!canManage()||(window.LIVE&&LIVE.on&&!['admin','hr'].includes(LIVE.profile&&LIVE.profile.role)))return;
 PCR.filter(r=>r.status==='Pending Approval'&&r.wfi).forEach(r=>{const w=WFI.find(x=>x.id===r.wfi);if(w&&['Approved','Rejected'].includes(w.status)){const s=[...w.steps].reverse().find(x=>x.by)||{};pcrDone(r,w.status==='Approved',s.comment||'',nm_(s.by))}})}

/* ---------- files ---------- */
const readF=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(new Error('read'));r.readAsDataURL(f)});
async function prepF(f){
 if(f.type==='application/pdf'){if(f.size>MB5)throw new Error(L('The PDF is larger than 5 MB','PDF 5 MB से बड़ी है'));return{name:f.name,type:f.type,size:f.size,data:await readF(f)}}
 if(!/^image\//.test(f.type))throw new Error(L('Only a photo or a PDF','सिर्फ़ फ़ोटो या PDF'));
 const src=await readF(f), im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(L('This photo cannot be read. Try a JPG photo.','यह फ़ोटो पढ़ी नहीं जा सकी। JPG फ़ोटो लगाएँ।')));i.src=src});
 const k=Math.min(1,1800/Math.max(im.width,im.height)), c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
 const d=c.toDataURL('image/jpeg',.82);return{name:(f.name||'photo').replace(/\.[^.]+$/,'')+'.jpg',type:'image/jpeg',size:Math.round(d.length*.75),data:d}}
/* the file goes up first, so a request is never sent without its file */
async function sendF(f){if(!live()||!f.data.startsWith('data:'))return f;if(navigator.onLine===false)throw new Error(L('No internet. Please try again.','इंटरनेट नहीं है। फिर कोशिश करें।'));
 const blob=await (await fetch(f.data)).blob(), p=`${LIVE.profile.client_id}/PCR/${crypto.randomUUID()}.${f.type==='application/pdf'?'pdf':'jpg'}`;
 const r=await LIVE.sb.storage.from('files').upload(p,blob,{contentType:f.type,upsert:false});if(r.error)throw r.error;f.data='sbfile:'+p;return f}
async function urlF(f){const d=f.data||'';if(!d.startsWith('sbfile:'))return d;const r=await LIVE.sb.storage.from('files').createSignedUrl(d.slice(7),3600);if(r.error||!r.data)throw r.error||new Error('file');return r.data.signedUrl}
async function viewF(f){let u;try{u=await urlF(f)}catch(x){return toast(L('The file could not be opened','फ़ाइल नहीं खुल सकी'))}
 const img=/^image\//.test(f.type), wide=innerWidth>760;
 const bg=openModal(`<h3 style="overflow-wrap:anywhere">${e_(f.name)}</h3>${img?`<img src="${e_(u)}" alt="" style="max-width:100%;max-height:70vh;display:block;margin:auto">`:wide?`<iframe src="${e_(u)}" style="width:100%;height:70vh;border:1px solid var(--line)"></iframe>`:`<p>${L('This is a PDF file.','यह PDF फ़ाइल है।')}</p>`}<div class="acts"><a class="btn btn-o" href="${e_(u)}" target="_blank" rel="noopener"${u.startsWith('data:')?` download="${e_(f.name)}"`:''}>${L('Open file','फ़ाइल खोलें')}</a><button type="button" class="btn btn-p" data-close>${L('Close','बंद करें')}</button></div>`,(x,c)=>c());bg.querySelector('form').style.maxWidth='820px'}
/* the file part of a form */
function filePart(bg,list){const box=bg.querySelector('[data-pufiles]');if(!box)return;
 const draw=()=>{box.innerHTML=list.map((f,i)=>`<div class="pu-r"><small style="margin:0">${e_(f.name)} · ${f.size>1048576?(f.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(f.size/1024))+' KB'}</small><a href="#" data-pux="${i}">${L('Remove','हटाएँ')}</a></div>`).join('');box.querySelectorAll('[data-pux]').forEach(a=>a.onclick=ev=>{ev.preventDefault();list.splice(+a.dataset.pux,1);draw()})};
 const er=m=>{bg.querySelector('#me').textContent=m||''};
 bg.querySelectorAll('[data-puin]').forEach(i=>i.onchange=async()=>{const fs=[...i.files];i.value='';er('');for(const f of fs){if(list.length>=MAXF){er(L(`At most ${MAXF} files in one request`,`एक माँग में ज़्यादा से ज़्यादा ${MAXF} फ़ाइलें`));break}try{list.push(await prepF(f))}catch(x){er(`${f.name}: ${x.message}`)}}draw()})}
const fileHTML=l=>`<div style="grid-column:1/-1"><label>${l}</label><div class="pu-up"><label class="btn btn-o btn-s">📷 ${L('Take photo','फ़ोटो लें')}<input type="file" accept="image/*" capture="environment" data-puin hidden></label><label class="btn btn-o btn-s">📎 ${L('Choose file','फ़ाइल चुनें')}<input type="file" accept="image/*,application/pdf" multiple data-puin hidden></label></div><div data-pufiles></div></div>`;

/* ---------- the forms ---------- */
const P=pcrInp, bad=(c,m)=>{if(c)throw new Error(m)};
const FORMS={
 contact:{html:e=>`${P('mobile',L('Mobile','मोबाइल'),e.mobile,'maxlength="10" inputmode="numeric"')}${P('email',L('Email','ईमेल'),e.email)}
   <div style="grid-column:1/-1"><b>${L('Current address','मौजूदा पता')}</b></div><div style="grid-column:1/-1"><label>${L('House, street, area','घर, गली, इलाका')}</label><input class="inp" name="c_line" value="${e_(e.c_line)}"></div>${locPickHTML('c',{s:e.c_s,d:e.c_d,y:e.c_y})}${P('c_pin',L('Pincode','पिनकोड'),e.c_pin,'maxlength="6" inputmode="numeric"')}
   <div style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="p_same" ${e.p_same?'checked':''}> ${L('Permanent address is the same','स्थायी पता भी यही है')}</label></div>
   <div data-pup class="fgrid" style="grid-column:1/-1;${e.p_same?'display:none':''}"><div style="grid-column:1/-1"><b>${L('Permanent address','स्थायी पता')}</b></div><div style="grid-column:1/-1"><label>${L('House, street, area','घर, गली, इलाका')}</label><input class="inp" name="p_line" value="${e_(e.p_line)}"></div>${locPickHTML('p',{s:e.p_s,d:e.p_d,y:e.p_y})}${P('p_pin',L('Pincode','पिनकोड'),e.p_pin,'maxlength="6" inputmode="numeric"')}</div>`,
  read:(v,e,n,o)=>{const T=k=>(v[k]||'').trim();bad(!/^[6-9]\d{9}$/.test(T('mobile')),L('Mobile must be 10 digits','मोबाइल 10 अंकों का हो'));bad(T('email')&&!/^\S+@\S+\.\S+$/.test(T('email')),L('Email is not valid','ईमेल सही नहीं'));
   ['c_pin','p_pin'].forEach(k=>bad(T(k)&&!/^\d{6}$/.test(T(k)),L('Pincode must be 6 digits','पिनकोड 6 अंकों का हो')));
   ['mobile','email'].forEach(k=>{if(T(k)!==(e[k]||'')){n[k]=T(k);o[k]=e[k]||''}});
   const val=(k)=>/_[sdy]$/.test(k)?(+v[k]||0):T(k), old=k=>/_[sdy]$/.test(k)?(+e[k]||0):(e[k]||''), same=!!v.p_same;
   if(AK('c').some(k=>val(k)!==old(k)))AK('c').forEach(k=>{n[k]=val(k);o[k]=old(k)});
   if(same!==!!e.p_same||(!same&&AK('p').some(k=>val(k)!==old(k)))){AK('p').forEach(k=>{n[k]=same?old(k):val(k);o[k]=old(k)});n.p_same=same?'1':'';o.p_same=e.p_same||''}}},
 emerg:{html:e=>[1,2].map(i=>P(`ec${i}_name`,L(`Contact ${i}: name`,`संपर्क ${i}: नाम`),e[`ec${i}_name`])+P(`ec${i}_rel`,L('Relation','रिश्ता'),e[`ec${i}_rel`])+P(`ec${i}_mob`,L('Mobile','मोबाइल'),e[`ec${i}_mob`],'maxlength="10" inputmode="numeric"')).join(''),
  read:(v,e,n,o)=>{[1,2].forEach(i=>['name','rel','mob'].forEach(x=>{const k=`ec${i}_${x}`, nv=(v[k]||'').trim();bad(x==='mob'&&nv&&!/^\d{10}$/.test(nv),L('Mobile must be 10 digits','मोबाइल 10 अंकों का हो'));if(nv!==(e[k]||'')){n[k]=nv;o[k]=e[k]||''}}));bad(!(v.ec1_name||'').trim()||!(v.ec1_mob||'').trim(),L('Contact 1 needs a name and a mobile','संपर्क 1 में नाम और मोबाइल चाहिए'))}},
 edu:{html:e=>`<div><label>${L('Highest education','सर्वोच्च शिक्षा')}</label><select class="inp" name="edu">${eduOpts(e.edu||'')}</select></div>${P('edu2',L('Course or stream','कोर्स या स्ट्रीम'),e.edu2,'maxlength="80"')}`,note:['Upload the marksheet or degree in My documents.','मार्कशीट या डिग्री "मेरे दस्तावेज़" में डालें।'],
  read:(v,e,n,o)=>{bad(!v.edu,L('Choose your highest education','अपनी सर्वोच्च शिक्षा चुनें'));['edu','edu2'].forEach(k=>{const nv=(v[k]||'').trim();if(nv!==(e[k]||'')){n[k]=nv;o[k]=e[k]||''}})}},
 bank:{proof:1,html:e=>{const b=BANK[e.id]||{};return P('holder',L('Account holder','खाताधारक'),b.holder||e.name)+P('bank',L('Bank','बैंक'),e.bank)+P('ifsc','IFSC',e.ifsc,'maxlength="11" style="text-transform:uppercase"')+P('acc',L('Account number','खाता संख्या'),'','maxlength="18" inputmode="numeric" placeholder="'+e_(mask(e.acc||''))+'"')},note:['Photo of the cancelled cheque or the first page of the passbook. Salary keeps going to the old account until HR approves.','कैंसल चेक या पासबुक के पहले पन्ने की फ़ोटो। HR के मंज़ूर करने तक सैलरी पुराने खाते में ही जाएगी।'],
  read:(v,e,n,o)=>{const b=BANK[e.id]||{}, f=(v.ifsc||'').toUpperCase().trim(), a=(v.acc||'').trim();bad(!v.holder.trim()||!v.bank.trim(),L('Fill the holder and the bank','खाताधारक और बैंक भरें'));bad(!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f),L('IFSC is not valid','IFSC सही नहीं'));bad(!/^\d{9,18}$/.test(a),L('Account number must be 9 to 18 digits','खाता संख्या 9 से 18 अंकों की हो'));
   Object.assign(n,{holder:v.holder.trim(),bank:v.bank.trim(),ifsc:f,acc:a});Object.assign(o,{holder:b.holder||e.name,bank:e.bank||'',ifsc:e.ifsc||'',acc:e.acc||''})}},
 ident:{proof:1,html:e=>P('pan','PAN','','maxlength="10" style="text-transform:uppercase" placeholder="'+e_(mask(e.pan||''))+'"')+P('aadhaar',L('Aadhaar','आधार'),'','maxlength="12" inputmode="numeric" placeholder="'+e_(mask(e.aadhaar||''))+'"'),note:['Write only the number you want to change, and attach a photo of that card.','जो नंबर बदलना है सिर्फ़ वही लिखें, और उस कार्ड की फ़ोटो लगाएँ।'],
  read:(v,e,n,o)=>{const p=(v.pan||'').toUpperCase().trim(), a=(v.aadhaar||'').replace(/\s/g,'');bad(p&&!/^[A-Z]{5}\d{4}[A-Z]$/.test(p),L('PAN is not valid','PAN सही नहीं'));bad(a&&!/^\d{12}$/.test(a),L('Aadhaar must be 12 digits','आधार 12 अंकों का हो'));if(p&&p!==(e.pan||'')){n.pan=p;o.pan=e.pan||''}if(a&&a!==(e.aadhaar||'')){n.aadhaar=a;o.aadhaar=e.aadhaar||''}}},
 name:{proof:1,html:e=>P('name',L('Name','नाम'),e.name)+`<div><label>${L('Date of birth','जन्म तिथि')}</label><input class="inp" type="date" name="dob" value="${e_(e.dob)}"></div>`,note:['Attach a proof: Aadhaar, PAN or school certificate.','प्रमाण लगाएँ: आधार, PAN या स्कूल का प्रमाणपत्र।'],
  read:(v,e,n,o)=>{const m=v.name.trim();bad(!m||!v.dob,L('Fill the name and the date of birth','नाम और जन्म तिथि भरें'));bad(v.dob>TODAY_S,L('Date of birth cannot be in the future','जन्म तिथि भविष्य की नहीं हो सकती'));if(m!==(e.name||'')){n.name=m;o.name=e.name||''}if(v.dob!==(e.dob||'')){n.dob=v.dob;o.dob=e.dob||''}}},
 doc:{proof:1,html:(e,pre)=>`<div style="grid-column:1/-1"><label>${L('Document type','दस्तावेज़ का प्रकार')}</label><select class="inp" name="type">${GR.map(g=>`<optgroup label="${e_(L(g[1],g[2]))}">${DT.filter(x=>x[1]===g[0]).map(x=>`<option value="${e_(x[0])}" ${x[0]===pre?'selected':''}>${e_(L(x[2],x[3]))}</option>`).join('')}</optgroup>`).join('')}</select></div><div style="grid-column:1/-1"><label data-putl></label><input class="inp" name="title" maxlength="80"></div>`,
  read:(v,e,n)=>{const g=dt(v.type)[1], T=(v.title||'').trim();bad(g==='old'&&!T,L('Write the company name','कंपनी का नाम लिखें'));bad(g==='oth'&&!T,L('Write the name of the document','दस्तावेज़ का नाम लिखें'));Object.assign(n,{type:v.type,title:T})}}
};
pcrModal=function(kind,pre){const e=empById(me()), F=FORMS[kind];if(!e||!F)return;
 if(kind!=='doc'&&pendOf(e.id,kind))return toast(L('A request for this is already with HR','इसकी एक माँग पहले से HR के पास है'));
 const files=[];let busy=false;
 const bg=openModal(`<h3>${kind==='doc'?L('Add document','दस्तावेज़ जोड़ें'):L(...PCR_K[kind])}</h3><div class="fgrid">${F.html(e,pre)}${F.proof?fileHTML(kind==='doc'?L('Photo or PDF (up to 5 MB each) *','फ़ोटो या PDF (हर एक 5 MB तक) *'):L('Proof: photo or PDF (up to 5 MB each) *','प्रमाण: फ़ोटो या PDF (हर एक 5 MB तक) *')):''}</div>${F.note?`<p class="rule">${L(...F.note)}</p>`:''}<div id="me" style="color:var(--bad);font-size:13px;margin-top:8px"></div><p class="rule">${L('This goes to HR. It changes only after approval.','यह HR के पास जाएगा। मंज़ूरी के बाद ही बदलेगा।')}</p><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p" data-pusend>${L('Send to HR','HR को भेजें')}</button></div>`,async(f,close)=>{
  if(busy)return;const er=m=>{bg.querySelector('#me').textContent=m}, n={}, o={};er('');
  try{F.read(Object.fromEntries(new FormData(f)),e,n,o)}catch(x){return er(x.message)}
  if(!Object.keys(n).length)return er(L('Nothing is changed','कुछ बदला नहीं'));if(F.proof&&!files.length)return er(L('Attach a photo or a PDF','फ़ोटो या PDF लगाएँ'));
  const b=bg.querySelector('[data-pusend]');busy=true;b.disabled=true;b.textContent=L('Sending…','भेज रहे हैं…');
  try{for(const x of files)await sendF(x)}catch(x){busy=false;b.disabled=false;b.textContent=L('Send to HR','HR को भेजें');return er(L('The file could not be sent: ','फ़ाइल नहीं जा सकी: ')+(x.message||x))}
  const r=pcrSubmit(e.id,kind,n,o,files);let bad_='';try{if(live()&&window.lvFlush)bad_=await window.lvFlush()}catch(x){bad_=x.message||String(x)}
  close();toast(bad_?L('Not saved yet: ','अभी सेव नहीं हुआ: ')+bad_:`${r.no} ${L('sent to HR','HR को भेजा गया')}`);render()});
 filePart(bg,files);
 const c=bg.querySelector('[name=p_same]');if(c)c.onchange=()=>{bg.querySelector('[data-pup]').style.display=c.checked?'none':''};
 const ty=bg.querySelector('[name=type]');if(ty){const lb=()=>{const g=dt(ty.value)[1];bg.querySelector('[data-putl]').textContent=g==='old'?L('Company name *','कंपनी का नाम *'):g==='oth'?L('Name of the document *','दस्तावेज़ का नाम *'):L('Note (optional)','नोट (ज़रूरी नहीं)')};ty.onchange=lb;lb()}};

/* ---------- the employee: my profile ---------- */
pcrPanel=function(e){if(!e)return '';const join=a=>a.filter(Boolean).map(e_).join(' · ');
 const R=[['contact',join([e.mobile,locAddr(e,'c')])],['emerg',e.ec1_name?join([e.ec1_name+(e.ec1_rel?' ('+e.ec1_rel+')':''),e.ec1_mob]):''],['edu',join([eduName(e.edu),e.edu2])],['bank',e.acc?join([e.bank,mask(e.acc)]):''],['ident',join([e.pan&&'PAN '+mask(e.pan),e.aadhaar&&L('Aadhaar ','आधार ')+mask(e.aadhaar)])],['name',join([e.name,e.dob&&fmtD(e.dob)])]];
 const mine=mineOf(e.id).slice(0,10);
 return `<div class="pu-g" style="margin-bottom:16px"><div class="card"><h3>${L('Update my details','मेरे विवरण बदलें')}</h3><p style="font-size:13px;color:var(--muted);margin:0 0 4px">${L('Your change goes to HR. The old detail stays until HR approves.','आपका बदलाव HR के पास जाता है। मंज़ूरी तक पुरानी जानकारी ही रहती है।')}</p>${R.map(([k,v])=>row(L(...PCR_K[k]),v||L('Not filled','भरा नहीं'),pendOf(e.id,k)?st(''):`<button type="button" class="btn btn-o btn-s" data-pcrnew="${k}">${L('Change','बदलें')}</button>`)).join('')}</div>
 <div class="card"><h3>${L('My requests','मेरी माँगें')}</h3>${mine.map(r=>row(r.kind==='doc'?e_(dtN(r.n.type)):L(...PCR_K[r.kind]),`${r.no} · ${fmtY(r.at)}${r.status==='Rejected'&&r.reason?'<br>'+L('Reason','कारण')+': '+e_(r.reason):''}`,st(r.status))).join('')||`<small style="color:var(--muted)">${L('Nothing sent yet','अभी कुछ नहीं भेजा')}</small>`}</div></div>`};

/* ---------- documents, in four groups: the person sees the own ones, HR and Admin see everyone's ---------- */
window.puDocs=function(e){if(!e||!maySee(e.id))return '';const own=+e.id===+me(), k=(()=>{try{return KYC[e.id]||{}}catch(x){return{}}})();
 const it=[...newest(EDOC.filter(d=>+d.emp===+e.id)).map(d=>({g:dt(d.type)[1],type:d.type,title:d.title,st:'Approved',files:d.files,src:'E|'+d.id,by:d.verBy,at:d.verAt})),
  ...mineOf(e.id).filter(r=>r.kind==='doc'&&r.status!=='Approved'&&!(r.status==='Rejected'&&PCR.some(x=>x.kind==='doc'&&+x.emp===+e.id&&x.id>r.id&&x.n.type===r.n.type&&(x.n.title||'')===(r.n.title||'')))).map(r=>({g:dt(r.n.type)[1],type:r.n.type,title:r.n.title,st:r.status,files:r.files,src:'P|'+r.id,why:r.reason}))];
 const up=ty=>own?`<button type="button" class="btn btn-o btn-s" data-puadd="${e_(ty)}">${L('Upload','अपलोड करें')}</button>`:`<span class="pill p-warn">${L('Not given','नहीं दिया')}</span>`;
 const line=x=>row(e_(dtN(x.type)),[x.title&&e_(x.title),x.by&&L('Checked by','जाँचा')+' '+e_(x.by)+' · '+fmtY(x.at),x.why&&L('Reason','कारण')+': '+e_(x.why)].filter(Boolean).join('<br>'),fl(x.files,x.src)+' '+st(x.st)+(x.st==='Rejected'&&own?up(x.type):''));
 const must=['Aadhaar','PAN','Bank proof','Photo'].filter(ty=>!it.some(x=>x.type===ty)).map(ty=>{const y=dt(ty)[4], q=y&&k[y], ok=ty==='Bank proof'?(()=>{try{return bankOk(e.id)}catch(x){return false}})():q&&q.st==='Verified';
  return row(e_(dtN(ty)),'',(q&&q.file?`<a href="${e_(q.file)}" target="_blank" rel="noopener">📄 ${L('View','देखें')}</a> `:'')+(ok?st('Approved'):q&&q.st==='Submitted'?st(''):up(ty)))});
 return `<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><h3 style="margin:0">${own?L('My documents','मेरे दस्तावेज़'):L('Documents','दस्तावेज़')}</h3>${own?`<button type="button" class="btn btn-p" data-puadd="10th">+ ${L('Add document','दस्तावेज़ जोड़ें')}</button>`:''}</div>
 <div class="pu-g">${GR.map(g=>{const l=[...(g[0]==='id'?must:[]),...it.filter(x=>x.g===g[0]).map(line)];return `<div class="card"><h3>${L(g[1],g[2])}</h3>${l.join('')||`<small style="color:var(--muted)">${L('Nothing here yet','अभी कुछ नहीं')}</small>`}</div>`}).join('')}</div></div>`};
/* Employee 360 > Documents: the groups first. For the person the old KYC table is left out, the first group says the same */
const _cd=_ckDoc71;
ckDoc=function(e){let h=_cd(e);const own=+e.id===+me();if(own&&h.indexOf('<div class="grid g2"')>0)h=h.slice(h.indexOf('<div class="grid g2"'));return puDocs(e)+h};

/* ---------- HR: the requests, as cards ---------- */
ckReq=function(){settle();const E=can('ck_req','E'), all=newest(PCR), pend=all.filter(r=>r.status==='Pending Approval'), done=all.filter(r=>r.status!=='Pending Approval').slice(0,60);
 const card=r=>{const e=empById(r.emp)||{}, p=r.status==='Pending Approval', mine=E&&(!r.wfi||myWfTask(r.wfi))&&(!(+r.emp===+me())||myWfTask(r.wfi));
  return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><div><b>${e_(e.name)}</b><small style="display:block;color:var(--muted)">${e_(e.code)} · ${r.no} · ${fmtY(r.at)}</small></div>${p?'':st(r.status)}</div><div style="margin:10px 0"><small style="color:var(--muted)">${L(...PCR_K[r.kind])}</small>${pcrDiff(r)}${(r.files||[]).length?`<div style="margin-top:6px;display:flex;gap:10px;flex-wrap:wrap;font-size:13px">${fl(r.files,'P|'+r.id)}</div>`:''}</div>
  ${p?(mine?`<div style="display:flex;gap:8px"><button type="button" class="btn btn-p btn-s" data-puok="${r.id}">${L('Approve','मंज़ूर')}</button><button type="button" class="btn btn-o btn-s btn-d" data-puno="${r.id}">${L('Reject, with reason','अस्वीकार, कारण के साथ')}</button></div>`:`<small style="color:var(--muted)">${L('Waiting with','इनके पास बाकी')} ${e_((()=>{const w=WFI.find(x=>x.id===r.wfi), s=w&&w.steps[w.step];return s&&s.holders.map(nm_).join(', ')||'HR'})())}</small>`):`<small style="color:var(--muted)">${e_(r.apprBy)}${r.reason?' · '+e_(r.reason):''}</small>`}</div>`};
 const box=(l,m)=>l.length?`<div class="pu-g">${l.map(card).join('')}</div>`:`<div class="card empty">${m}</div>`;
 return `<p style="color:var(--muted);font-size:13px;margin:6px 0 12px">${L('Changes and documents sent by employees. The record changes only when you approve.','कर्मचारियों के भेजे बदलाव और दस्तावेज़। रिकॉर्ड आपकी मंज़ूरी पर ही बदलता है।')}</p><div class="sec-t">${L('Waiting','बाकी')} (${pend.length})</div>${box(pend,L('Nothing is waiting','कुछ बाकी नहीं'))}${done.length?`<div class="sec-t" style="margin-top:16px">${L('Done','निपटे')}</div>${box(done)}`:''}`};
function decide(r,ok,why){const tk=r.wfi?myWfTask(r.wfi):null;if(tk)wfDecide(tk.id,ok,why||'',me());else if(!r.wfi&&canManage()&&+r.emp!==+me())pcrDone(r,ok,why||'',nm_(me()));else{toast(L('This is not with you','यह आपके पास नहीं है'));return false}return true}

/* ---------- clicks ---------- */
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-pufile],[data-puadd],[data-puok],[data-puno]');if(!b)return;const d=b.dataset;ev.preventDefault();
 if(d.pufile){const [w,id,i]=d.pufile.split('|'), r=(w==='E'?EDOC:PCR).find(x=>+x.id===+id);if(r&&maySee(r.emp)&&(r.files||[])[+i])viewF(r.files[+i]);return}
 if(d.puadd)return pcrModal('doc',d.puadd);
 const r=PCR.find(x=>+x.id===+(d.puok||d.puno));if(!r||!can('ck_req','E'))return;
 if(d.puok){if(decide(r,true)){toast(L('Approved','मंज़ूर'));render()}return}
 const bg=openModal(`<h3>${L('Reject','अस्वीकार')} ${r.no}</h3><label>${L('Reason (the employee will see it)','कारण (कर्मचारी को दिखेगा)')} *</label><textarea class="inp" name="c" rows="3"></textarea><div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Reject','अस्वीकार')}</button></div>`,(f,close)=>{const c=(new FormData(f).get('c')||'').trim();if(!c)return bg.querySelector('#me').textContent=L('Write the reason','कारण लिखें');close();if(decide(r,false,c)){toast(L('Rejected','अस्वीकार'));render()}})});
}catch(e){console.error('profupd',e)}})();
