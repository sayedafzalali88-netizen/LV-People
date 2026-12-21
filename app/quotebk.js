/* Quotation with a wage breakup (the sheet of a security agency: Basic, VDA, extra hours, PF, ESIC ... Grand Total, one column per grade).
   Setup: Core Setting > Clients & Sites > Quotation heads (hours 8/12, days 26/30/31, grades, the list of heads).
   In a quotation (New Clients): "One rate per guard" (as before) or "Wage breakup". The Grand Total of the first grade becomes the rate
   that goes for approval. The quotation keeps a copy of the heads it was made with, so a later change of the setup never changes an old quotation.
   The PDF gets the breakup in the format of the sheet, with the company letterhead (name, logo tile, address, phone, e-mail, id). */
(function(){
'use strict';
window.SLBK=window.SLBK||{};
try{if(!CONFIG.includes('SLBK'))CONFIG.push('SLBK')}catch(e){}
const DEF=()=>({hrs:12,days:31,zone:'Zone-A',title:'Minimum Wages State Govt.',
 grades:[{id:'g1',name:'Security Guard'},{id:'g2',name:'Security Supervisor'}],
 heads:[
  {id:'h1',name:'Basic',k:'in'},{id:'h2',name:'Variable DA',k:'in'},
  {id:'h3',name:'Total (Basic+VDA)',k:'sub',b:['h1','h2']},
  {id:'h4',name:'Extra hours',k:'xh',b:['h3'],when:'h12'},
  {id:'h5',name:'Total amount',k:'sub',b:['h3','h4']},
  {id:'h6',name:'PF',k:'pct',v:12,b:['h3']},
  {id:'h7',name:'ESIC',k:'pct',v:3.25,b:['h5']},
  {id:'h8',name:'National Holiday',k:'pct',v:1.25,b:['h3']},
  {id:'h9',name:'Uniform Washing Allowance',k:'fix',v:200},
  {id:'h10',name:'Bonus',k:'pct',v:8.33,b:['h3']},
  {id:'h11',name:'Total',k:'sub',b:['h5','h6','h7','h8','h9','h10']},
  {id:'h12',name:'Relever Charges',k:'pct',v:16.67,b:['h5'],when:'d3031'},
  {id:'h13',name:'Sub Total',k:'sub',b:['h11','h12']},
  {id:'h14',name:'Service Charge',k:'pct',v:10,b:['h13']},
  {id:'h15',name:'Grand Total Monthly',k:'sub',b:['h13','h14'],gt:1}]});
const cp=o=>JSON.parse(JSON.stringify(o));
/* the setup as it is now (the defaults until somebody saves a change) */
const cfg=()=>{const d=DEF();return {hrs:+SLBK.hrs||d.hrs,days:+SLBK.days||d.days,zone:SLBK.zone!=null?SLBK.zone:d.zone,title:SLBK.title!=null?SLBK.title:d.title,
  grades:Array.isArray(SLBK.grades)&&SLBK.grades.length?SLBK.grades:d.grades,heads:Array.isArray(SLBK.heads)&&SLBK.heads.length?SLBK.heads:d.heads}};
const own=()=>{if(!Array.isArray(SLBK.heads)||!SLBK.heads.length){const c=cfg();SLBK.hrs=c.hrs;SLBK.days=c.days;SLBK.zone=c.zone;SLBK.title=c.title;SLBK.grades=cp(c.grades);SLBK.heads=cp(c.heads)}return SLBK};
const r2=x=>Math.round((+x+1e-9)*100)/100;
const f2=n=>(+n||0).toFixed(2);
const act=(h,hrs,days)=>!h.when||(h.when==='h12'&&+hrs===12)||(h.when==='d3031'&&+days>=30);
const pctOf=(h,hrs,pc)=>h.k==='xh'?Math.max(0,(+hrs-8)/8*100):h.k==='pct'?(pc&&pc[h.id]!=null?+pc[h.id]:+h.v||0):null;
/* amounts of every active head for one grade: vals = what is typed for the typed heads, pc = changed percentages / fixed amounts of this quotation */
function calc(heads,hrs,days,vals,pc){const amt={};
  heads.filter(h=>act(h,hrs,days)).forEach(h=>{let a=0;const sum=()=>(h.b||[]).reduce((s,i)=>s+(amt[i]||0),0);
    if(h.k==='in')a=+((vals||{})[h.id])||0;
    else if(h.k==='fix')a=+(pc&&pc[h.id]!=null?pc[h.id]:h.v)||0;
    else if(h.k==='pct'||h.k==='xh')a=sum()*pctOf(h,hrs,pc)/100;
    else a=sum();
    amt[h.id]=a});/* like the sheet: nothing is rounded in between, only shown with 2 decimals */
  return amt}
const dutyDays=d=>+d===31?'30/31':String(d);
const dutyLine=(hrs,days)=>`${hrs} Hrs for ${dutyDays(days)} Days Duty.`;
const KIND={in:['Typed in each quotation','हर कोटेशन में लिखें'],fix:['Fixed ₹','तय ₹'],pct:['% of other heads','दूसरी हेड का %'],sub:['Subtotal of heads','हेड का जोड़'],xh:['Extra hours (hours above 8)','एक्स्ट्रा घंटे (8 से ऊपर)']};
const WHEN={'':['Always','हमेशा'],h12:['Only 12 hr','सिर्फ़ 12 घंटे'],d3031:['Only 30 / 31 days','सिर्फ़ 30 / 31 दिन']};
const canEdit=()=>{try{return ['admin','hr'].includes(state.role)||can('settings','E')}catch(e){return false}};
const orgName=()=>{try{return ORGS.org||''}catch(e){return ''}};

/* ------------- Core Setting > Clients & Sites > Quotation heads ------------- */
{const g=SGR.find(x=>x.id==='slset');
 if(g){g.en='Clients & Sites';g.hi='क्लाइंट और साइट';if(!g.tabs.includes('slbk'))g.tabs.push('slbk')}
 NEWT.slbk=['Quotation heads','कोटेशन की हेड'];
 const _st=settingsTabOn;settingsTabOn=function(k){if(k==='slbk'){try{return modOn('sales')&&_st('slqset')}catch(e){return false}}return _st.apply(this,arguments)}}
const nameOf=(c,id)=>{const h=c.heads.find(x=>x.id===id);return h?h.name:'?'};
window.slBkTab=function(){const c=cfg(),E=canEdit(),dis=E?'':'disabled',chip=(a,k,v,on)=>`<button type="button" class="btn btn-s ${on?'btn-p':'btn-o'}" ${dis} data-${k}="${v}">${a}</button>`;
  const how=h=>h.k==='in'||h.k==='sub'&&!(h.b||[]).length?L(...KIND.in):h.k==='xh'?L('(extra hours ÷ 8) × ','(एक्स्ट्रा घंटे ÷ 8) × ')+(h.b||[]).map(i=>nameOf(c,i)).join(' + '):h.k==='fix'?L(...KIND.fix):h.k==='pct'?'% '+L('of','का')+' '+(h.b||[]).map(i=>nameOf(c,i)).join(' + '):L('Subtotal','जोड़')+': '+(h.b||[]).map(i=>nameOf(c,i)).join(' + ');
  const warn=(h,i)=>(h.b||[]).some(b=>c.heads.findIndex(x=>x.id===b)>i)?` <span class="pill p-bad" title="${L('Uses a head that is below it','नीचे की हेड इस्तेमाल करती है')}">⚠</span>`:'';
  return `<p style="color:var(--muted);font-size:13px;margin:6px 0 12px">${L('The heads of the wage breakup that can be put on a quotation. Hours, days and the percentages here are the defaults; each quotation can change them.','कोटेशन में डालने वाली वेतन-ब्रेकअप की हेड। यहाँ के घंटे, दिन और % डिफ़ॉल्ट हैं; हर कोटेशन में बदले जा सकते हैं।')}</p>
  <div class="card"><div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
   <span><b>${L('Default working hours','डिफ़ॉल्ट काम के घंटे')}:</b> ${chip('8 hr','bkshrs',8,c.hrs===8)} ${chip('12 hr','bkshrs',12,c.hrs===12)}</span>
   <span><b>${L('Default working days','डिफ़ॉल्ट काम के दिन')}:</b> ${[26,30,31].map(d=>chip(d,'bksdays',d,c.days===d)).join(' ')}</span>
   <label style="margin:0">${L('Zone','ज़ोन')} <input class="inp" style="width:9em" data-bkszone value="${esc(c.zone)}" ${dis}></label>
   <label style="margin:0">${L('Title line','टाइटल लाइन')} <input class="inp" style="width:22em;max-width:100%" data-bkstitle value="${esc(c.title)}" ${dis}></label></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><b>${L('Grades (columns)','ग्रेड (कॉलम)')}:</b>${c.grades.map(g=>`<span style="display:inline-flex;gap:4px;align-items:center"><input class="inp" style="width:11em" data-bkgname="${g.id}" value="${esc(g.name)}" ${dis}>${E&&c.grades.length>1?`<button type="button" class="btn btn-o btn-s btn-d" data-bkgdel="${g.id}" title="${L('Remove','हटाएँ')}">✕</button>`:''}</span>`).join('')}${E?`<button type="button" class="btn btn-o btn-s" data-bkgadd>+ ${L('Add grade','ग्रेड जोड़ें')}</button>`:''}</div>
   <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>${L('Heads','हेड')}</b>${E?`<button type="button" class="btn btn-p btn-s" data-bkhadd>+ ${L('Add head','हेड जोड़ें')}</button>`:''}</div>
   <div style="overflow:auto"><table class="tbl nocard"><thead><tr><th>#</th><th>${L('Head','हेड')}</th><th>${L('How it is worked out','कैसे निकलती है')}</th><th style="text-align:right">${L('Value','मान')}</th><th>${L('Used when','कब लगती है')}</th><th>${L('Prints','छपती है')}</th><th></th></tr></thead><tbody>
   ${c.heads.map((h,i)=>`<tr style="${h.k==='sub'?'font-weight:700;background:var(--bg)':''}"><td>${i+1}</td><td>${esc(h.name)}${warn(h,i)}</td><td>${esc(how(h))}</td><td style="text-align:right">${h.k==='pct'?h.v+' %':h.k==='fix'?'₹ '+h.v:h.k==='xh'?'auto':''}</td><td>${esc(L(...WHEN[h.when||'']))}</td><td>${h.np?L('No','नहीं'):L('Yes','हाँ')}</td>
    <td style="white-space:nowrap;text-align:right">${E?`<button type="button" class="btn btn-o btn-s" data-bkhup="${h.id}" ${i?'':'disabled'}>↑</button> <button type="button" class="btn btn-o btn-s" data-bkhdn="${h.id}" ${i<c.heads.length-1?'':'disabled'}>↓</button> <button type="button" class="btn btn-o btn-s" data-bkhed="${h.id}">✎</button> <button type="button" class="btn btn-o btn-s btn-d" data-bkhdel="${h.id}">🗑</button>`:''}</td></tr>`).join('')}</tbody></table></div>
   <small style="color:var(--muted)">${L('Used when: "Only 12 hr" and "Only 30 / 31 days" heads switch on and off by themselves with the hours and days chosen in a quotation.','"सिर्फ़ 12 घंटे" और "सिर्फ़ 30 / 31 दिन" वाली हेड कोटेशन में चुने घंटे-दिन के हिसाब से अपने आप लगती या हटती हैं।')}</small>
   ${E?`<div class="acts" style="justify-content:flex-start;margin-top:10px"><button type="button" class="btn btn-o btn-s" data-bkreset>${L('Back to the default heads','डिफ़ॉल्ट हेड पर वापस')}</button></div>`:''}</div>`};

function headModal(id){const c=cfg(),h=id?c.heads.find(x=>x.id===id):null,i=h?c.heads.indexOf(h):c.heads.length,before=c.heads.slice(0,h?i:c.heads.length);
  const ti=c.heads.findIndex(y=>y.k==='sub'&&(y.b||[]).length>=4),dflt=(ti>0?c.heads[ti-1]:c.heads.filter(y=>y.k!=='sub').slice(-1)[0]||{}).id;
  const after=h?'':`<label>${L('Put it after','इसके बाद रखें')}<select class="inp" name="after">${c.heads.map((x,j)=>`<option value="${x.id}" ${x.id===dflt?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`;
  openModal(`<h3>${h?L('Edit head','हेड बदलें'):L('Add a head','हेड जोड़ें')}</h3>
   <label>${L('Name','नाम')}<input class="inp" name="name" required maxlength="60" value="${esc(h?h.name:'')}"></label>
   <label>${L('Kind','प्रकार')}<select class="inp" name="k">${Object.keys(KIND).map(k=>`<option value="${k}" ${h&&h.k===k?'selected':''}>${esc(L(...KIND[k]))}</option>`).join('')}</select></label>
   <label>${L('Value (% for a percentage, ₹ for a fixed amount)','मान (% या ₹)')}<input class="inp" name="v" type="number" step="0.01" min="0" value="${h&&h.v!=null?h.v:''}"></label>
   <div><label>${L('Worked out from these heads (percentage, subtotal, extra hours)','इन हेड से निकलेगा (%, जोड़, एक्स्ट्रा घंटे)')}</label><div style="display:flex;flex-wrap:wrap;gap:4px 14px">${before.map(x=>`<label style="margin:0;font-weight:400"><input type="checkbox" name="b" value="${x.id}" ${h&&(h.b||[]).includes(x.id)?'checked':''}> ${esc(x.name)}</label>`).join('')||`<small>${L('No head above it yet.','ऊपर कोई हेड नहीं।')}</small>`}</div></div>
   <label>${L('Used when','कब लगेगी')}<select class="inp" name="when">${Object.keys(WHEN).map(k=>`<option value="${k}" ${(h&&h.when||'')===k?'selected':''}>${esc(L(...WHEN[k]))}</option>`).join('')}</select></label>
   <label style="font-weight:400"><input type="checkbox" name="pr" ${h&&h.np?'':'checked'}> ${L('Print it on the quotation','कोटेशन पर छापें')}</label>${after}
   <div class="acts"><button type="button" class="btn btn-o" data-close>${L('Cancel','रद्द')}</button><button class="btn btn-p">${L('Save','सेव')}</button></div>`,(F,close)=>{
    const fd=new FormData(F),name=String(fd.get('name')||'').trim(),k=fd.get('k'),v=+fd.get('v')||0,b=fd.getAll('b');
    if(!name)return toast(L('Write the name','नाम लिखें'));
    if((k==='pct'||k==='sub'||k==='xh')&&!b.length)return toast(L('Choose the heads it is worked out from','चुनें कि किन हेड से निकलेगा'));
    const S=own(),o={id:h?h.id:'h'+Date.now().toString(36),name,k};
    if(k==='pct'||k==='fix')o.v=v;if(k!=='in'&&k!=='fix')o.b=b;const w=fd.get('when');if(w)o.when=w;if(!fd.get('pr'))o.np=1;if(h&&h.gt)o.gt=1;
    if(h)S.heads[S.heads.findIndex(x=>x.id===h.id)]=o;else{const j=S.heads.findIndex(x=>x.id===fd.get('after'));S.heads.splice(j<0?S.heads.length:j+1,0,o)}
    try{audit('Clients & Sites','Quotation head',name,h?'edited':'added')}catch(e){}close();toast(L('Saved','सेव हो गया'));render()})}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-bkshrs],[data-bksdays],[data-bkgadd],[data-bkgdel],[data-bkhadd],[data-bkhed],[data-bkhdel],[data-bkhup],[data-bkhdn],[data-bkreset]');if(!b||!canEdit())return;
  const d=b.dataset,S=own(),mv=(id,dir)=>{const i=S.heads.findIndex(x=>x.id===id),j=i+dir;if(i<0||j<0||j>=S.heads.length)return;[S.heads[i],S.heads[j]]=[S.heads[j],S.heads[i]];render()};
  if(d.bkshrs){S.hrs=+d.bkshrs;render();return}
  if(d.bksdays){S.days=+d.bksdays;render();return}
  if('bkgadd' in d){S.grades.push({id:'g'+Date.now().toString(36),name:L('New grade','नया ग्रेड')});render();return}
  if(d.bkgdel){if(S.grades.length<2)return;S.grades=S.grades.filter(x=>x.id!==d.bkgdel);render();return}
  if('bkhadd' in d){headModal(null);return}
  if(d.bkhed){headModal(d.bkhed);return}
  if(d.bkhup){mv(d.bkhup,-1);return}
  if(d.bkhdn){mv(d.bkhdn,1);return}
  if(d.bkhdel){const h=S.heads.find(x=>x.id===d.bkhdel);if(!h)return;const users=S.heads.filter(x=>(x.b||[]).includes(h.id));
    openModal(`<h3>${L('Delete this head?','यह हेड हटानी है?')}</h3><p>"${esc(h.name)}" ${L('will be removed from the setup. Old quotations keep what they were made with.','सेटअप से हट जाएगी। पुराने कोटेशन जैसे बने थे वैसे रहेंगे।')}</p>${users.length?`<p class="pill p-warn" style="display:block;white-space:normal">${L('It is also taken out of','इसे इनमें से भी हटाया जाएगा')}: ${users.map(x=>esc(x.name)).join(', ')}</p>`:''}<div class="acts"><button type="button" class="btn btn-o" data-close>${L('Cancel','रद्द')}</button><button class="btn btn-d">${L('Delete','हटाएँ')}</button></div>`,(F,close)=>{
      S.heads=S.heads.filter(x=>x.id!==h.id);S.heads.forEach(x=>{if(x.b)x.b=x.b.filter(i=>i!==h.id)});try{audit('Clients & Sites','Quotation head',h.name,'deleted')}catch(e){}close();render()});return}
  if('bkreset' in d){openModal(`<h3>${L('Back to the default heads?','डिफ़ॉल्ट हेड पर वापस?')}</h3><p>${L('Your own heads, grades and percentages here are replaced by the default ones.','यहाँ की आपकी हेड, ग्रेड और % डिफ़ॉल्ट से बदल जाएँगे।')}</p><div class="acts"><button type="button" class="btn btn-o" data-close>${L('Cancel','रद्द')}</button><button class="btn btn-p">${L('Yes, reset','हाँ, वापस करें')}</button></div>`,(F,close)=>{Object.keys(SLBK).forEach(k=>delete SLBK[k]);close();render()})}});
document.addEventListener('change',ev=>{const t=ev.target;if(!t.matches||!canEdit())return;
  if(t.matches('[data-bkszone]')){own().zone=t.value.trim();return}
  if(t.matches('[data-bkstitle]')){own().title=t.value.trim();return}
  if(t.matches('[data-bkgname]')){const g=own().grades.find(x=>x.id===t.dataset.bkgname);if(g&&t.value.trim())g.name=t.value.trim()}});

/* ------------- in a quotation (New Clients > a client) ------------- */
const BKS={lid:null,mode:'rate',hrs:12,days:31,zone:'',title:'',vals:{},pc:{},n:{}};
function sync(l){if(BKS.lid===l.id)return BKS;const c=cfg();Object.assign(BKS,{lid:l.id,mode:'rate',hrs:c.hrs,days:c.days,zone:c.zone,title:c.title,vals:{},pc:{},n:{}});
  const r=l.req||{};BKS.n[c.grades[0].id]=+r.tot||(+l.m||0)+(+l.f||0)||1;if(c.grades[1])BKS.n[c.grades[1].id]=+l.sup||0;return BKS}
const cur=()=>{const c=cfg();return {c,amt:c.grades.map(g=>calc(c.heads,BKS.hrs,BKS.days,BKS.vals[g.id],BKS.pc))}};
function editor(l){if(!l)return '';const S=sync(l),{c,amt}=cur(),seg=(k,a,on)=>`<button type="button" class="${on?'on':''}" data-bkmode="${k}">${a}</button>`;
  const head=`<div class="seg" style="margin:0 0 8px;flex-wrap:wrap">${seg('rate',L('One rate per guard','एक रेट प्रति गार्ड'),S.mode==='rate')}${seg('bk',L('Wage breakup','वेतन ब्रेकअप'),S.mode==='bk')}</div>`;
  if(S.mode!=='bk')return `<div id="slBkW" style="margin-top:10px">${head}</div>`;
  const chip=(k,v,on)=>`<button type="button" class="btn btn-s ${on?'btn-p':'btn-o'}" data-${k}="${v}">${v}${k==='bkhrs'?' hr':''}</button>`;
  const hs=c.heads.filter(h=>act(h,S.hrs,S.days));
  const cell=(h,gi,g)=>{if(h.k==='in')return `<input class="inp" type="number" step="0.01" min="0" style="width:9em;text-align:right" data-bkin="${g.id}|${h.id}" value="${(S.vals[g.id]||{})[h.id]||''}">`;return `<span data-bkc="${g.id}|${h.id}">${f2(amt[gi][h.id])}</span>`};
  const pc=h=>h.k==='pct'?`<input class="inp" type="number" step="0.01" min="0" style="width:5.5em;text-align:right" data-bkpc="${h.id}" value="${S.pc[h.id]!=null?S.pc[h.id]:h.v}"> %`:h.k==='fix'?`₹ <input class="inp" type="number" step="0.01" min="0" style="width:5.5em;text-align:right" data-bkpc="${h.id}" value="${S.pc[h.id]!=null?S.pc[h.id]:h.v}">`:h.k==='xh'?f2(pctOf(h,S.hrs,S.pc)).replace(/\.00$/,'')+' %':'';
  return `<div id="slBkW" style="margin-top:10px">${head}
   <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><span><b>${L('Working hours','काम के घंटे')}:</b> ${chip('bkhrs',8,S.hrs===8)} ${chip('bkhrs',12,S.hrs===12)}</span><span><b>${L('Working days','काम के दिन')}:</b> ${[26,30,31].map(d=>chip('bkdays',d,S.days===d)).join(' ')}</span>
    <label style="margin:0">${L('Zone','ज़ोन')} <input class="inp" style="width:8em" data-bkzone value="${esc(S.zone)}"></label></div>
   <label style="margin:0 0 6px;display:block">${L('Title line','टाइटल लाइन')} <input class="inp" style="width:100%;max-width:30em" data-bktitle value="${esc(S.title)}"></label>
   <small style="color:var(--muted)">${esc(dutyLine(S.hrs,S.days))}</small>
   <div style="overflow:auto"><table class="tbl nocard" style="margin-top:6px"><thead><tr><th>${L('Head','हेड')}</th><th style="text-align:right">%</th>${c.grades.map(g=>`<th style="text-align:right">${esc(g.name)}</th>`).join('')}</tr></thead><tbody>
   ${hs.map(h=>`<tr style="${h.k==='sub'?'font-weight:700;background:var(--bg)':''}"><td>${esc(h.name)}</td><td style="text-align:right;white-space:nowrap">${pc(h)}</td>${c.grades.map((g,gi)=>`<td style="text-align:right">${cell(h,gi,g)}</td>`).join('')}</tr>`).join('')}
   <tr><td>${L('Number of persons','कितने व्यक्ति')}</td><td></td>${c.grades.map(g=>`<td style="text-align:right"><input class="inp" type="number" min="0" style="width:6em;text-align:right" data-bkn="${g.id}" value="${S.n[g.id]||0}"></td>`).join('')}</tr></tbody></table></div>
   <small style="color:var(--muted)">${L('Percentages come from Core Setting and can be changed for this quotation only. The Grand Total of the first grade is the rate that goes for approval. GST is chosen below, as before.','% Core Setting से आते हैं और सिर्फ़ इसी कोटेशन के लिए बदले जा सकते हैं। पहले ग्रेड का Grand Total ही अप्रूवल में जाने वाला रेट है। GST नीचे पहले जैसा चुनें।')}</small></div>`}
const gtId=c=>(c.heads.filter(h=>h.gt).slice(-1)[0]||c.heads.filter(h=>act(h,BKS.hrs,BKS.days)).slice(-1)[0]||{}).id;
/* the rate box follows the first grade's Grand Total */
function pushRate(){if(BKS.mode!=='bk')return;const {c,amt}=cur(),v=r2(amt[0][gtId(c)]||0),i=document.getElementById('slRate');if(i){i.value=v;i.readOnly=true;i.dispatchEvent(new Event('input',{bubbles:true}))}}
function liveCells(){const {c,amt}=cur();c.grades.forEach((g,gi)=>Object.keys(amt[gi]).forEach(id=>{const e=document.querySelector(`[data-bkc="${g.id}|${id}"]`);if(e)e.textContent=f2(amt[gi][id])}));pushRate()}
{const _r=window.render;window.render=render=function(){const x=_r.apply(this,arguments);try{if(state.page==='sales'&&BKS.mode==='bk')pushRate()}catch(e){}return x}}
document.addEventListener('click',ev=>{if(state.page!=='sales')return;const b=ev.target.closest&&ev.target.closest('[data-bkmode],[data-bkhrs],[data-bkdays]');if(!b)return;const d=b.dataset;
  if(d.bkmode){BKS.mode=d.bkmode;if(d.bkmode==='rate'){const i=document.getElementById('slRate');if(i)i.readOnly=false}render();return}
  if(d.bkhrs){BKS.hrs=+d.bkhrs;render();return}
  if(d.bkdays){BKS.days=+d.bkdays;render()}});
document.addEventListener('input',ev=>{if(state.page!=='sales')return;const t=ev.target;if(!t.dataset)return;
  if(t.dataset.bkin){const [g,h]=t.dataset.bkin.split('|');(BKS.vals[g]=BKS.vals[g]||{})[h]=t.value;liveCells();return}
  if(t.dataset.bkpc){BKS.pc[t.dataset.bkpc]=t.value===''?0:+t.value;liveCells();return}
  if(t.dataset.bkn){BKS.n[t.dataset.bkn]=+t.value||0;return}
  if('bkzone' in t.dataset){BKS.zone=t.value;return}
  if('bktitle' in t.dataset){BKS.title=t.value}});
/* sales.js asks: is the breakup on for this client; is it complete; what to keep in the quotation */
const mode=l=>!!l&&BKS.lid===l.id&&BKS.mode==='bk';
function check(){const {c,amt}=cur();const typed=c.heads.filter(h=>h.k==='in'&&act(h,BKS.hrs,BKS.days));
  if(!(amt[0][gtId(c)]>0))return L('Type the '+(typed[0]?typed[0].name:'wages')+' of the first grade','पहले ग्रेड की '+(typed[0]?typed[0].name:'वेतन')+' लिखें');return ''}
function snap(){const c=cfg();return {hrs:BKS.hrs,days:BKS.days,zone:BKS.zone,title:BKS.title,
  grades:c.grades.map(g=>({id:g.id,name:g.name,vals:cp(BKS.vals[g.id]||{}),n:BKS.n[g.id]||0})),
  heads:c.heads.filter(h=>act(h,BKS.hrs,BKS.days)).map(h=>{const o=cp(h);if((h.k==='pct'||h.k==='fix')&&BKS.pc[h.id]!=null)o.v=+BKS.pc[h.id];return o})}}

/* ------------- the PDF page ------------- */
function page(l,x){const B=x.bk;if(!B)return '';
  const gr=B.grades||[],amt=gr.map(g=>calc(B.heads,B.hrs,B.days,g.vals,null)),hs=B.heads.filter(h=>!h.np),lastPct=hs.filter(h=>h.k==='pct').slice(-1)[0];
  const td='border:1px solid #222;padding:2px 6px',r_=td+';text-align:right',org=orgName();
  let head='';try{head=ltHeadHTML()}catch(e){head=`<div style="font-size:20px;font-weight:700">${esc(org)}</div>`}
  return `<div id="bkpg" style="margin-top:28px">${head}
   <div style="text-align:right;font-weight:700;margin-top:12px">${esc(B.zone||'')}</div>
   ${B.title?`<div style="background:#ffff00;border:2px solid #000;font-weight:700;padding:2px 8px;font-size:12.5px">${esc(B.title)}</div>`:''}
   <div style="border:1px solid #222;border-top:${B.title?0:1}px;text-align:center;padding:3px 0"><div style="font-weight:700;font-size:14px">${esc(String(org).toUpperCase())}</div><div style="font-weight:700;font-size:12px">${esc(dutyLine(B.hrs,B.days))}</div><div style="font-weight:700;font-size:11px">${L('Security Services','सिक्योरिटी सेवाएँ')}</div></div>
   <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="${td}">${L('SL No.','क्र.')}</th><th style="${td}">${L('Description','विवरण')}</th><th style="${td}">%</th>${gr.map(g=>`<th style="${td}">${esc(g.name)}</th>`).join('')}</tr></thead><tbody>
   ${hs.map((h,i)=>{const bold=h.k==='sub'||h.k==='xh'&&false,p=h.k==='pct'||h.k==='xh'?f2(pctOf(h,B.hrs,null)).replace(/\.?0+$/,'')+'%':'';
     return `<tr style="${h.gt?'background:#e8e8e8;':''}"><td style="${td}">${i+1}</td><td style="${td};${bold||h.gt?'font-weight:700':''}">${esc(h.name)}</td><td style="${td};text-align:center;${lastPct&&h.id===lastPct.id?'background:#ffff00':''}">${p}</td>${gr.map((g,gi)=>`<td style="${r_};${bold||h.gt?'font-weight:700':''}">${f2(amt[gi][h.id])}</td>`).join('')}</tr>`}).join('')}</tbody></table>
   <div style="margin-top:22px;font-size:12px"><b>${L('Sign & Seal','हस्ताक्षर और मुहर')}</b><br><i>${L('Thanking You.','धन्यवाद।')}</i><br><i>${L('Yours Faithfully','आपका विश्वासी')}</i><br><i>${L('For','की ओर से')} ${esc(org)}</i></div></div>`}
/* in the PDF the breakup starts on a new A4 page */
function fit(doc){const p=doc.getElementById('bkpg');if(!p)return;const pg=1123.5,top=p.offsetTop,need=Math.ceil((top+1)/pg)*pg-top;p.style.marginTop=Math.max(0,need)+'px'}

window.BK={editor,mode,check,snap,page,fit,calc,cfg,dutyLine,DEF};
})();
