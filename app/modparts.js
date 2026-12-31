/* ================= Parts inside a module, client by client =================
   A module has screens that everybody needs and optional parts. An optional part is on when a KPI that uses it is in the client's KPI pack.
   The Mirror-HR team can set a part by hand (Clients (live) > Edit): clients.parts = {pms:{audit:true}}; a part that is not in it follows the pack.
   Off only hides the part: the tab, its Inbox work and the work the system makes by itself. The data stays. */
(function(){
const MP={pms:{
 always:['Overview, KPI dashboard, KPI performance, Score desk, Evaluation, Close PMS month, KPI assignment','ओवरव्यू, KPI डैशबोर्ड, KPI परफ़ॉर्मेंस, स्कोर डेस्क, इवैल्यूएशन, PMS महीना बंद करें, KPI असाइनमेंट'],
 parts:[
  {id:'audit',n:['Audits and Checklists','ऑडिट और चेकलिस्ट'],tabs:['audit','chk'],use:k=>k.method==='Audit'||['KPI-028','KPI-031','KPI-032'].includes(k.id),none:['No KPI of audits or checklists in the pack','पैक में ऑडिट या चेकलिस्ट की कोई KPI नहीं']},
  {id:'counsel',n:['Counselling','काउंसलिंग'],tabs:['counsel'],use:k=>k.id==='KPI-025',none:['KPI-025 is not in the pack','KPI-025 पैक में नहीं है']},
  {id:'pcase',n:['Performance cases','परफ़ॉर्मेंस केस'],tabs:['pcase'],use:k=>k.id==='KPI-068',none:['KPI-068 is not in the pack','KPI-068 पैक में नहीं है']}]}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defOf=(m,p)=>MP[m]&&MP[m].parts.find(x=>x.id===p);
/* kpis: [{id,method}] of the client's pack. A client without a pack yet has every part on */
const auto=(d,kpis)=>!kpis.length||kpis.some(d.use);
const setOf=(parts,m,p)=>{const v=parts&&parts[m]&&parts[m][p];return typeof v==='boolean'?v:null};

/* ---------- in the client's own screens ---------- */
const partOn=(m,p)=>{const d=defOf(m,p);if(!d)return true;try{if(LIVE.on&&LIVE.platform)return true;const s=setOf(LIVE.client&&LIVE.client.parts,m,p);if(s!==null)return s;return auto(d,KPI.filter(k=>!k._hidden))}catch(e){return true}};
window.partOn=partOn;
const offTabs=m=>MP[m].parts.filter(d=>!partOn(m,d.id)).flatMap(d=>d.tabs);
const _pt=pmsTabs;pmsTabs=function(){const off=offTabs('pms');return _pt.apply(this,arguments).filter(x=>!off.includes(x))};
const _iv=ibVirtual;ibVirtual=function(){const r=_iv.apply(this,arguments), off=offTabs('pms');return off.length?r.filter(x=>!(x&&x.page==='pms'&&off.includes(x.tab))):r};
const _ao=autoOn;autoOn=function(k){return k==='pcase'&&!partOn('pms','pcase')?false:_ao.apply(this,arguments)};
const _cs=ctSync;ctSync=function(){if(!partOn('pms','counsel'))return;return _cs.apply(this,arguments)};

/* ---------- in the client form of the Mirror-HR team ---------- */
/* kpis null = still loading */
window.mpBoxes=function(o){/* {mods:[ids], name:fn, sel:[ids], parts, kpis, fresh} */
 return `<div data-mpwrap>${o.mods.map(m=>{const on=o.sel.includes(m), M=MP[m];
  return `<div class="mp-m${M?' mp-has':''}"><label><input type="checkbox" name="mod" value="${E(m)}" ${on?'checked':''}> <b>${o.name(m)}</b><small data-mpst="${E(m)}"></small></label>${M?`<div class="mp-in" data-mpin="${E(m)}"></div>`:''}</div>`}).join('')}</div>`};
window.mpBind=function(root,o){const st={parts:JSON.parse(JSON.stringify(o.parts||{})),kpis:o.kpis};
 const draw=()=>{root.querySelectorAll('[data-mpst]').forEach(s=>{const m=s.dataset.mpst, on=root.querySelector(`input[name=mod][value="${m}"]`).checked, M=MP[m], box=root.querySelector(`[data-mpin="${m}"]`);
   if(box)box.style.display=on?'':'none';
   if(!on){s.textContent=L('Not given','नहीं दिया');return}
   if(!M){s.textContent=L('All parts on','सब चालू');return}
   if(!st.kpis){s.textContent='…';box.textContent='';return}
   const rows=M.parts.map(d=>{const hand=setOf(st.parts,m,d.id), a=auto(d,st.kpis);return{d,hand,a,v:hand===null?a:hand,ks:st.kpis.filter(d.use).map(k=>k.id)}});
   s.textContent=`${rows.filter(r=>r.v).length} / ${rows.length} ${L('optional parts on','वैकल्पिक हिस्से चालू')}`;
   box.innerHTML=`<div class="mp-h">${L('Always with it','हमेशा साथ')}</div><div class="mp-p mp-al">✓ <span>${L(...M.always)}</span></div><div class="mp-h">${L('Optional parts','वैकल्पिक हिस्से')}</div>`+rows.map(r=>{
    const why=r.ks.length?`${r.ks.join(', ')} ${L('in the pack','पैक में है')}`:!st.kpis.length?L('No KPI pack yet: after the pack is made, it follows the pack','KPI पैक अभी नहीं बना: बनने के बाद पैक के हिसाब से होगा'):L(...r.d.none);
    return `<div class="mp-p"><label><input type="checkbox" data-mpp="${m}|${r.d.id}" ${r.v?'checked':''}><span><b>${L(...r.d.n)}</b><small>${why}</small></span></label><span class="mp-r">${r.hand===null?`<span class="pill ${r.v?'p-ok':''}">${L('Auto','अपने आप')}: ${r.v?L('On','चालू'):L('Off','बंद')}</span>`:`<span class="pill p-warn">${L('Set by you','आपने तय किया')}: ${r.v?L('On','चालू'):L('Off','बंद')}</span> <button type="button" class="btn btn-o btn-s" data-mpr="${m}|${r.d.id}">${L('Reset','रीसेट')}</button>`}</span></div>`}).join('')})};
 root.addEventListener('change',e=>{const c=e.target;if(c.name==='mod')return draw();if(!c.dataset.mpp)return;const [m,p]=c.dataset.mpp.split('|');(st.parts[m]=st.parts[m]||{})[p]=c.checked;draw()});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-mpr]');if(!b)return;const [m,p]=b.dataset.mpr.split('|');if(st.parts[m]){delete st.parts[m][p];if(!Object.keys(st.parts[m]).length)delete st.parts[m]}draw()});
 draw();
 return{parts:()=>st.parts,changed:()=>JSON.stringify(st.parts)!==JSON.stringify(o.parts||{}),kpis:k=>{st.kpis=k;draw()}}};
const css=document.createElement('style');css.textContent=`.mp-m{border:1px solid var(--line);border-radius:8px;margin-top:6px;overflow:hidden}.mp-m>label{display:flex;align-items:center;gap:8px;margin:0;padding:7px 10px;cursor:pointer}.mp-m>label small{margin-left:auto;font-weight:400;color:var(--muted);font-size:12px;text-align:right}
.mp-in{border-top:1px solid var(--line);padding-bottom:4px}.mp-h{font-size:11px;font-weight:700;color:var(--muted);padding:8px 12px 2px}.mp-p{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 22px;flex-wrap:wrap}.mp-p>label{display:flex;gap:9px;align-items:flex-start;margin:0;font-weight:400;flex:1;min-width:180px;cursor:pointer}.mp-p small{display:block;color:var(--muted);font-size:12px}.mp-r{display:flex;flex-direction:column;align-items:flex-end;gap:4px}.mp-r .pill:not(.p-ok):not(.p-warn){background:var(--line)}.mp-al{color:var(--muted);font-size:13px;flex-wrap:nowrap;align-items:flex-start}`;document.head.appendChild(css);
})();
