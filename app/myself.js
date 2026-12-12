/* =====================================================================================
   My Space = Employee 360 of me. The same tabs as the Employee 360 that HR opens for anyone,
   locked to the person himself, without the HR-only tabs (Counselling, Exit, History).
   Each tab shows the 360 data and the buttons to do the work (apply leave, open payslip...).
   What is not part of an employee's record (notice board, polls, tickets...) is in "Company & help".
   ===================================================================================== */
(function(){try{
const L_=(a,b)=>L(a,b), esc_=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TABS=[
 ['ov','Overview','सारांश',e=>ckOv(e).replace(/^\s*<div class="grid g4"[\s\S]*?(?=<div class="grid g2">)/,'').replace(/Waiting on this employee/g,'Waiting on you').replace(/इस कर्मचारी पर बाकी/g,'आप पर बाकी'),[['help','myreq','']]],
 ['prof','Profile','प्रोफ़ाइल',e=>ckProf(e),[['me','profile','']]],
 ['doc','Documents','दस्तावेज़',e=>ckDoc(e),[]],
 ['att','Attendance','हाज़िरी',e=>ckAtt(e),[['time','attendance','mine'],['time','attreq','mine'],['time','locreq','']]],
 ['sal','Salary','सैलरी',null,[['pay','payroll','mine'],['pay','payroll','tax'],['pay','payroll','earned']]],
 ['adv','Advance','एडवांस',e=>ckAdv(e),[['pay','payroll','adv']]],
 ['lv','Leave','छुट्टी',e=>ckLv(e),[['time','leave','mine'],['time','leave','short'],['time','leave','encash'],['time','leave','hol']]],
 ['exp','Expense','एक्सपेंस',e=>ckExp(e),[['pay','expense','rep'],['pay','expense','adv'],['pay','expense','trip']]],
 ['ast','Assets','एसेट',e=>ckAsset(e),[['help','myasset','mine'],['help','myasset','req']]],
 ['train','Training','ट्रेनिंग',e=>ckTrain(e),[['learn','training','tmine'],['learn','library','']]],
 ['let','Letters','पत्र',e=>ckLetter(e),[['co','engage','letters']]],
 ['perf','Performance','परफ़ॉर्मेंस',e=>ckPerf(e),[['work','pms','mine'],['work','pms','mycareer']]],
 ['more','Company & help','कंपनी और मदद',null,[]]
];
const SECTAB={time:'att',pay:'sal',work:'more',learn:'train',help:'more',co:'more',me:'prof',other:'more'};
const used=new Set();TABS.forEach(t=>t[4].forEach(([k,p,tv])=>used.add(p+'|'+tv)));
const findIt=(sec,p,tv)=>{const s=(window.msSecs?msSecs():[]).find(x=>x.k===sec);return s&&s.items.find(i=>i.p===p&&i.tv===tv)};
const bar=links=>{const bs=links.map(([k,p,tv])=>{const it=findIt(k,p,tv);return it?`<button type="button" class="btn btn-o btn-s" data-msgo="${esc_(k)}|${esc_(p)}|${esc_(tv)}">${esc_(it.label)} →</button>`:''}).join('');return bs?`<div class="tools" style="margin:0 0 12px;flex-wrap:wrap;gap:8px"><small style="color:var(--muted)">${L_('Do it','काम करें')}:</small>${bs}</div>`:''};
const more=()=>{const names={work:['My work','मेरा काम'],help:['Help','मदद'],co:['Company','कंपनी'],other:['Other','और']};
  const all=(window.msSecs?msSecs():[]).filter(s=>['work','help','co','other'].includes(s.k)).map(s=>({s,items:s.items.filter(i=>!used.has(i.p+'|'+i.tv))})).filter(x=>x.items.length);
  return all.length?`<div class="ms-secs">${all.map(({s,items})=>`<div class="card ms-sec"><h3>${esc_(L_(...(names[s.k]||s.n)))}<small>${items.length}</small></h3><ul>${items.map(it=>`<li data-msgo="${esc_(s.k)}|${esc_(it.p)}|${esc_(it.tv)}"><span>${esc_(it.label)}</span>${it.mod&&it.mod!==it.label?`<small>${esc_(it.mod)}</small>`:''}</li>`).join('')}</ul></div>`).join('')}</div>`:`<div class="card empty"><p>${L_('Nothing to show yet.','अभी दिखाने को कुछ नहीं।')}</p></div>`};
function self(){const e=empById(me());if(!e)return null;
  if(state.msSec){state.mst=SECTAB[state.msSec]||'ov';state.msSec=null}
  const t0=TABS.some(x=>x[0]===state.mst)?state.mst:'ov', T=TABS.find(x=>x[0]===t0), nm=(e.name||'').split(' ')[0], st=ckStat(e), mg=e.mgr?nm_(+e.mgr):'—';
  let body;try{body=t0==='sal'?`<div class="card"><p style="color:var(--muted);margin:0">${L_('Your payslips, tax and salary earned open from the buttons above.','आपकी पे-स्लिप, टैक्स और कमाई ऊपर के बटन से खुलती है।')}</p></div>`:t0==='more'?more():T[3](e)}catch(x){body=`<div class="card empty">${L_('Could not load this tab.','यह टैब नहीं खुल सका।')}</div>`}
  return `<div class="page-h"><div><h1>${nm?L_('Namaste, ','नमस्ते, ')+esc_(nm):L_('My Space','मेरी जगह')}</h1><p>${L_('Everything about you, in one place.','आपके बारे में सब कुछ, एक जगह।')}</p></div></div>
 <div class="card" style="margin-bottom:12px"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div class="av" style="width:48px;height:48px;font-size:20px">${esc_((e.name||'?')[0])}</div><div style="flex:1;min-width:200px"><h3 style="margin:0">${esc_(e.name)} <small style="color:var(--muted)">${esc_(e.code||'')}</small></h3><small style="color:var(--muted)">${esc_(nm_x('desigs',e.desig))} · ${esc_(nm_x('depts',e.dept))} · ${esc_(nm_x('branches',e.branch))} · ${L_('Manager','मैनेजर')}: ${esc_(mg)} · ${L_('Joined','जॉइन')} ${fmtY(e.doj)}</small></div><span class="pill ${st[0]}">${st[1]}</span></div></div>
 ${t0==='ov'&&window.msTilesHTML?msTilesHTML():''}
 <div class="tabs" style="margin-top:0;flex-wrap:wrap">${TABS.map(x=>`<button type="button" data-mst="${x[0]}" class="${t0===x[0]?'on':''}">${L_(x[1],x[2])}</button>`).join('')}</div>${bar(T[4])}${body}`}
const nm_x=(a,id)=>{try{return nm(a,id)}catch(e){return ''}};
const _ph=placeholder;placeholder=function(P){if(P==='myspace'){const h=self();if(h!=null)return h}return _ph.apply(this,arguments)};
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-mst]');if(!b||!b.closest('#main')||state.page!=='myspace')return;state.mst=b.dataset.mst;render();scrollTo(0,0)});
}catch(e){console.error('myself',e)}})();
