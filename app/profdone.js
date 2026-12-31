/* =====================================================================================
   How complete is a profile: 10 things, 10% each (5 details, 5 documents). A thing counts when HR has approved it.
   - the person: a box on Home until 100%, and "what is left" on top of the profile
   - HR and Admin: Employees page (boxes, a column, a list with Remind) and a report
   Uses the requests and documents of profupd.js.
   ===================================================================================== */
(function(){try{
const e_=s=>esc(s==null?'':String(s));
const kyc=(id,i)=>{const k=KYC[id]&&KYC[id][i];return k?k.st:''}, ed=(id,f)=>EDOC.some(d=>+d.emp===+id&&f(d.type));
const pend=(id,f)=>PCR.some(r=>+r.emp===+id&&r.status==='Pending Approval'&&f(r));
const EDU=['10th','12th','Diploma / ITI','Degree','Education certificate'];
const det=(k,en,hi,ok)=>({k,en,hi,btn:`data-pcrnew="${k}"`,doc:0,ok,wait:id=>pend(id,r=>r.kind===k)});
const doc=(ty,en,hi,ok,w)=>({k:ty,en,hi,btn:`data-puadd="${ty}"`,doc:1,ok,wait:id=>pend(id,r=>r.kind==='doc'&&(ty==='10th'?EDU.includes(r.n.type):r.n.type===ty))||!!(w&&kyc(id,w)==='Submitted')});
const IT=[
 det('contact','Mobile and address','मोबाइल और पता',e=>!!(e.mobile&&e.c_line)),
 det('emerg','Emergency contact','आपातकालीन संपर्क',e=>!!(e.ec1_name&&e.ec1_mob)),
 det('edu','Education','शिक्षा',e=>!!e.edu),
 det('bank','Bank details','बैंक विवरण',e=>!!(e.acc&&e.ifsc)),
 det('ident','PAN and Aadhaar number','PAN और आधार नंबर',e=>!!(e.pan&&e.aadhaar)),
 doc('Aadhaar','Aadhaar card','आधार कार्ड',e=>ed(e.id,x=>x==='Aadhaar')||kyc(e.id,'aadhaar')==='Verified','aadhaar'),
 doc('PAN','PAN card','पैन कार्ड',e=>ed(e.id,x=>x==='PAN')||kyc(e.id,'pan')==='Verified','pan'),
 doc('Bank proof','Bank proof','बैंक का प्रमाण',e=>ed(e.id,x=>x==='Bank proof')||bankOk(e.id)),
 doc('Photo','Photo','फ़ोटो',e=>ed(e.id,x=>x==='Photo')||kyc(e.id,'photo')==='Verified','photo'),
 doc('10th','Education certificate','शिक्षा प्रमाणपत्र',e=>ed(e.id,x=>EDU.includes(x)))];
const nmI=i=>L(i.en,i.hi);
const done=window.puDone=function(e){const left=[],ok=[];IT.forEach(i=>{let y=false,w=false;try{y=i.ok(e)}catch(x){}if(y)return ok.push(i);try{w=i.wait(e.id)}catch(x){}left.push({...i,w})});return{pct:ok.length*10,left,ok}};
const col=p=>p>=100?'var(--ok)':p<50?'var(--bad)':'#d97706';
const bar=p=>`<div class="pd-b"><i style="width:${p}%;background:${col(p)}"></i></div>`;
document.head.insertAdjacentHTML('beforeend',`<style>.pd-b{height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin:8px 0}.pd-b i{display:block;height:100%;border-radius:9px}.pd-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:14px}.pd-k button{text-align:left;font:inherit;color:inherit;margin:0;cursor:pointer;border:2px solid transparent}.pd-k button.on{border-color:var(--teal)}.pd-k b{display:block;font-size:22px;margin-top:2px}.pd-k small,.pd-r small{color:var(--muted)}.pd-r{display:grid;grid-template-columns:minmax(150px,1.2fr) 130px 2fr auto;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line)}.pd-r:last-child{border-bottom:0}.pd-r .n{cursor:pointer}.pd-r small{display:block}.pd-c{min-width:84px}.pd-c{min-width:60px}@media(min-width:761px){.pd-t th,.pd-t td{padding:7px 6px;font-size:11.5px;line-height:1.35}.pd-t th{font-size:11px;white-space:normal}.pd-t small{font-size:10.5px}.pd-t .av{width:26px;height:26px;font-size:11px}.pd-t .cell{gap:7px}.pd-t .pill{font-size:10.5px;padding:2px 7px}.pd-t .pd-a{position:sticky;right:0;background:var(--card,#fff);white-space:nowrap;text-align:right;box-shadow:-6px 0 6px -6px rgba(0,0,0,.18)}.pd-t .pd-a .btn{padding:4px 8px;font-size:11.5px}}@media(max-width:760px){.pd-r{grid-template-columns:1fr auto;gap:6px 12px}.pd-r .lf{grid-column:1/-1}.pd-desk{display:none}}</style>`);

/* ---------- the person ---------- */
const homeBox=cls=>{const id=me(), e=id&&empById(id);if(!e||state.role==='admin'||state.role==='platform'||!can('profile','V'))return '';const d=done(e);if(d.pct>=100)return '';const mine=d.left.filter(x=>!x.w).length;
 return `<button type="button" class="card ${cls||''}" data-pdgo style="display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:10px 0"><div style="display:flex;justify-content:space-between"><b>${L('My profile','मेरी प्रोफ़ाइल')}</b><b style="color:${col(d.pct)}">${d.pct}%</b></div>${bar(d.pct)}<div style="display:flex;justify-content:space-between;gap:8px;font-size:13px"><small style="color:var(--muted)">${mine?L(`${mine} thing${mine>1?'s are':' is'} left`,`${mine} चीज़ें बाकी`):L('Waiting for HR approval','HR की मंज़ूरी बाकी')}</small><b style="color:var(--teal)">${mine?L('Complete now','अभी पूरी करें'):L('View','देखें')} →</b></div></button>`};
window.puHomeBox=homeBox;
const _db=dashboard;dashboard=function(){const h=_db.apply(this,arguments);try{if(typeof h!=='string')return h;const b=homeBox('pd-desk');return b?b+h:h}catch(x){return h}};
const _pp=pcrPanel;pcrPanel=function(e){const h=_pp.apply(this,arguments);if(!e)return h;const d=done(e);if(d.pct>=100)return `<div class="card" style="margin-bottom:16px"><b style="color:var(--ok)">✓ ${L('Your profile is complete','आपकी प्रोफ़ाइल पूरी है')}</b></div>`+h;
 return `<div class="card" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between"><b>${L('Profile complete','प्रोफ़ाइल पूरी')}</b><b style="color:${col(d.pct)}">${d.pct}%</b></div>${bar(d.pct)}${d.left.map(i=>`<div class="pu-r"><span>${nmI(i)}</span>${i.w?`<span class="pill p-warn">${L('With HR','HR के पास')}</span>`:`<button type="button" class="btn btn-o btn-s" ${i.btn}>${i.doc?L('Upload','अपलोड करें'):L('Fill','भरें')}</button>`}</div>`).join('')}${d.ok.length?`<div style="margin-top:10px;font-size:13px"><b style="color:var(--ok)">✓ ${d.ok.length} ${L('done','पूरी')}</b> <span style="color:var(--muted)">${d.ok.map(nmI).join(', ')}</span></div>`:''}</div>`+h};

/* ---------- HR and Admin: the Employees page ---------- */
const hr=()=>canBase(), all=()=>DATA.emps.filter(e=>e.active).map(e=>({e,d:done(e)}));
/* the list: Profile % after the name, both managers at the end, then View and Edit (Employee 360 stays in its own menu) */
const mgN=v=>{const m=v&&empById(+v);return m?`${e_(m.name)}<small style="display:block;color:var(--muted)">${e_(m.code)}</small>`:'<span style="color:var(--muted)">—</span>'};
const _er=empRows;empRows=function(){const h=_er.apply(this,arguments), H=hr(), E=can('employees','E');
 return h.replace(/<tr data-ev="(\d+)">([\s\S]*?)<\/tr>/g,(m,id,b)=>{const e=empById(+id)||{}, k=b.lastIndexOf('<td'), n=b.indexOf('</td>')+5;let c='';if(H){const p=e.active?done(e).pct:null;c=p==null?'<td>—</td>':`<td><div class="pd-c"><b>${p}%</b>${bar(p)}</div></td>`}
  return `<tr data-ev="${id}">`+b.slice(0,n)+c+b.slice(n,k)+`<td>${mgN(e.mgr)}</td><td>${mgN(e.fm)}</td><td class="pd-a"><button type="button" class="btn btn-o btn-s">${t('view')}</button>${E?` <button type="button" class="btn btn-o btn-s" data-pdedit="${id}">${L('Edit','बदलें')}</button>`:''}</td></tr>`}).replace(/colspan="\d+"/,'colspan="13"')};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-pdedit]');if(!b)return;ev.preventDefault();ev.stopPropagation();if(!can('employees','E'))return;state.view={type:'edit',id:+b.dataset.pdedit};render();scrollTo(0,0)},true);
const thM=h=>h.replace('<th></th></tr></thead><tbody id="empTbl">',()=>`<th>${L('Reporting manager','रिपोर्टिंग मैनेजर')}</th><th>${L('Functional manager','फ़ंक्शनल मैनेजर')}</th><th class="pd-a"></th></tr></thead><tbody id="empTbl">`).replace('<table class="tbl">','<table class="tbl pd-t">');
const _ep=employeesPage;employeesPage=function(){const h=_ep.apply(this,arguments);if((state.view&&state.view.type)||h.indexOf('id="empTbl"')<0)return h;if(!hr())return thM(h);
 const A=all(), left=A.filter(x=>x.d.pct<100), full=A.filter(x=>x.d.pct>=100), wait=A.filter(x=>x.d.left.some(i=>i.w)), avg=A.length?Math.round(A.reduce((s,x)=>s+x.d.pct,0)/A.length):0, F=state.pdf||'';
 const k=(v,l,n,c)=>`<button type="button" class="card ${v&&F===v?'on':''}" data-pdf="${v}"><small>${l}</small><b style="color:${c}">${n}</b></button>`;
 const boxes=`<div class="sec-t">${L('Profile completion','प्रोफ़ाइल कितनी पूरी')}</div><div class="pd-k">${k('',L('Average','औसत'),avg+'%','inherit')}${k('full',L('Complete','पूरी'),full.length,'var(--ok)')}${k('left',L('Not complete','अधूरी'),left.length,'var(--bad)')}${k('wait',L('Waiting for HR','HR के पास बाकी'),wait.length,'#d97706')}</div>`;
 const i=h.indexOf('<div class="tools">');if(i<0)return h;
 if(!F)return h.slice(0,i)+boxes+thM(h.slice(i).replace('</th>',`</th><th>${L('Profile','प्रोफ़ाइल')}</th>`));
 const list=({full,left,wait}[F]||[]).slice().sort((a,b)=>a.d.pct-b.d.pct||String(a.e.code).localeCompare(String(b.e.code))), can_=list.filter(x=>x.d.left.some(q=>!q.w));
 return h.slice(0,i)+boxes+`<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0">${{full:L('Complete','पूरी'),left:L('Not complete','अधूरी'),wait:L('Waiting for HR','HR के पास बाकी')}[F]} (${list.length})</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-o btn-s" data-pdf="">${L('All employees','सभी कर्मचारी')}</button>${F==='wait'&&can('ck_req','V')?`<button type="button" class="btn btn-p btn-s" data-pdreq>${L('Open requests','माँगें खोलें')}</button>`:''}${F==='left'&&can_.length?`<button type="button" class="btn btn-p btn-s" data-pdrem="all">🔔 ${L('Remind all','सबको याद दिलाएँ')} ${can_.length}</button>`:''}</div></div>
 ${list.map(({e,d})=>`<div class="pd-r"><div class="n" data-pdview="${e.id}"><b>${e_(e.name)}</b><small>${e_(e.code)} · ${e_(nm('desigs',e.desig))}</small></div><div class="pd-c"><b>${d.pct}%</b>${bar(d.pct)}</div><div class="lf" style="font-size:13px">${d.left.map(q=>nmI(q)+(q.w?` <span style="color:#92580a">(${L('with HR','HR के पास')})</span>`:'')).join(', ')||`<span style="color:var(--ok)">✓ ${L('Nothing is left','कुछ बाकी नहीं')}</span>`}</div><div>${d.left.some(q=>!q.w)?`<button type="button" class="btn btn-o btn-s" data-pdrem="${e.id}">${L('Remind','याद दिलाएँ')}</button>`:''}</div></div>`).join('')||`<p style="color:var(--muted)">${L('No one here','यहाँ कोई नहीं')}</p>`}</div>`};
/* one reminder a day for a person: a second press the same day sends nothing */
function remind(ids){let n=0;ids.forEach(id=>{const e=empById(id), d=e&&done(e), l=d?d.left.filter(x=>!x.w):[], key='PDR|'+TODAY_S;if(!l.length||TASKS.some(x=>x.key===key+'|'+id))return;
  notify([id],`${L('Please complete your profile','कृपया अपनी प्रोफ़ाइल पूरी करें')} (${d.pct}%). ${L('Left','बाकी')}: ${l.map(nmI).join(', ')}`,{page:'profile'},key);n++});
 if(n)audit('Profile','Reminder sent',n+' employee(s)','');toast(n?L(`Reminder sent to ${n}`,`${n} को याद दिलाया`):L('Already reminded today','आज पहले ही याद दिला चुके हैं'))}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-pdgo],[data-pdf],[data-pdrem],[data-pdview],[data-pdreq]');if(!b)return;const d=b.dataset;
 if('pdgo' in d){resetViews();state.page='profile';state.ptab='personal';render();scrollTo(0,0);return}
 if(!hr())return;
 if('pdreq' in d){resetViews();state.page='cockpit';state.cktab='req';render();scrollTo(0,0);return}
 if('pdf' in d){state.pdf=state.pdf===d.pdf?'':d.pdf;render();return}
 if(d.pdview){state.view={type:'view',id:+d.pdview};state.ptab='personal';render();scrollTo(0,0);return}
 if(d.pdrem)remind(d.pdrem==='all'?all().filter(x=>x.d.pct<100).map(x=>x.e.id):[+d.pdrem])});
/* the report (Excel from the Reports page); a person who is not HR gets only the own row */
rp('emp_profile','employees','Profile completion','प्रोफ़ाइल कितनी पूरी','none','M',f=>({cols:[L('Code','कोड'),L('Name','नाम'),L('Branch','शाखा'),L('Department','विभाग'),L('Designation','पद'),L('Complete %','पूरी %'),L('Left','बाकी'),L('Waiting for HR','HR के पास बाकी')],rows:rptEmps(f).filter(e=>e.active&&(hr()||+e.id===+me())).map(e=>{const d=done(e);return[e.code,e.name,nm('branches',e.branch),nm('depts',e.dept),nm('desigs',e.desig),d.pct,d.left.filter(x=>!x.w).map(nmI).join(', '),d.left.filter(x=>x.w).map(nmI).join(', ')]})}));
}catch(e){console.error('profdone',e)}})();
