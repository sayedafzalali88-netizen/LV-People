/* Platform console: client details and SaaS billing.
   Details: the client's legal name, GSTIN, PAN, state, address, contact and signer, taken from its enquiry and kept in clients.profile.
   Billing: each cycle's invoice is worked out here from the client's accepted quotation (base fee of the cycle, extra employees of the
   previous cycle from its peak headcount, the one-time setup on the first invoice, GST as CGST+SGST or IGST). Nothing is stored until
   the SaaS owner looks at it and issues it; the server gives the number (PREFIX/26-27/0001). Payments, part payments and overdue follow. */
(function(){
const PB={loaded:false,busy:false,cl:[],inv:[],pay:[],enq:[],quo:[],emps:[],co:{},sel:null,f:'all',err:''};window.PB=PB;
const sb=()=>window.LIVE&&LIVE.sb, T0=()=>TODAY_S;
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const fd=s=>s?fmtY(String(s).slice(0,10)):'—';
const GSTC={'Jammu and Kashmir':'01','Himachal Pradesh':'02','Punjab':'03','Chandigarh':'04','Uttarakhand':'05','Haryana':'06','Delhi':'07','Rajasthan':'08','Uttar Pradesh':'09','Bihar':'10','Sikkim':'11','Arunachal Pradesh':'12','Nagaland':'13','Manipur':'14','Mizoram':'15','Tripura':'16','Meghalaya':'17','Assam':'18','West Bengal':'19','Jharkhand':'20','Odisha':'21','Chhattisgarh':'22','Madhya Pradesh':'23','Gujarat':'24','Dadra and Nagar Haveli and Daman and Diu':'26','Maharashtra':'27','Karnataka':'29','Goa':'30','Lakshadweep':'31','Kerala':'32','Tamil Nadu':'33','Puducherry':'34','Andaman and Nicobar Islands':'35','Telangana':'36','Andhra Pradesh':'37','Ladakh':'38'};
/* ---------- data ---------- */
async function every(mk){let out=[];for(let i=0;i<50;i++){const r=await mk().range(i*1000,i*1000+999);if(r.error)throw r.error;out=out.concat(r.data||[]);if((r.data||[]).length<1000)break}return out}
async function pbLoad(){const S=sb();if(!S||PB.busy)return;PB.busy=true;
  try{const [cl,e,q,co]=await Promise.all([S.from('clients').select('*'),S.from('enquiries').select('id,client_id,data,gstin,mobile'),S.from('quotations').select('id,enquiry_id,no,rev,status,data,accepted_at').eq('status','accepted'),S.from('platform_settings').select('value').eq('key','company').maybeSingle()]);
    PB.cl=(cl.data||[]).sort((a,b)=>a.created_at<b.created_at?-1:1);PB.enq=e.data||[];PB.quo=q.data||[];PB.co=(co.data&&co.data.value)||{};
    PB.emps=await every(()=>S.from('employees').select('client_id,doj,lwd,active,created_at,updated_at').order('id'));
    const [iv,py]=await Promise.all([S.from('platform_invoices').select('*').order('created_at',{ascending:false}),S.from('platform_payments').select('*').order('paid_on')]);
    PB.err=(iv.error||py.error||{}).message||'';PB.inv=iv.data||[];PB.pay=py.data||[];
    try{(LIVE.cl.rows||[]).forEach(r=>{const x=PB.cl.find(c=>c.id===r.id);if(x)r.profile=x.profile})}catch(x){}
  }catch(x){PB.err=x.message||String(x)}
  PB.loaded=true;PB.busy=false}
const enqOf=cid=>PB.enq.find(e=>e.client_id===cid);
const quoOf=cid=>{const e=enqOf(cid);return e?PB.quo.filter(q=>q.enquiry_id===e.id).sort((a,b)=>b.rev-a.rev)[0]||null:null};
const FIELDS=['legal','gstin','pan','state','address','pin','person','mobile','email','signer'];
function prof(c){const e=enqOf(c.id), d=(e&&e.data)||{}, qc=((quoOf(c.id)||{}).data||{}).client||{}, p=c.profile||{};
  const base={legal:d.legalName||d.legal||qc.name||'',gstin:d.gstin||(e&&e.gstin)||qc.gstin||'',pan:d.pan||'',state:d.state||qc.state||'',address:d.address||qc.address||'',pin:d.pin||'',person:d.person||qc.person||'',mobile:d.mobile||(e&&e.mobile)||qc.mobile||'',email:d.email||qc.email||'',signer:d.signer||''};
  const out={...base};FIELDS.forEach(k=>{if(k in p)out[k]=p[k]||''});return out}
window.pbMissing=c=>{if(!PB.loaded||!c||c.status==='test')return false;const x=PB.cl.find(r=>r.id===c.id)||c, p=prof(x);return !p.legal||!p.address||!p.state||!p.gstin};
function terms(c){const q=quoOf(c.id);if(!q)return null;const d=q.data||{};return{q,cycle:d.cycle||'Monthly',m:CYC[d.cycle]||1,base:+d.base||0,incl:+d.incl||c.employee_limit||0,rate:+d.rate||0,setup:+d.setup||0,plan:d.plan||''}}
function billFrom(c){const p=c.profile||{};if(p.billFrom)return p.billFrom;if(c.trial_end)return addD(String(c.trial_end).slice(0,10),1);const q=quoOf(c.id);return String((q&&q.accepted_at)||c.created_at||T0()).slice(0,10)}
function cycles(c,tm){const out=[];let s=billFrom(c);for(let k=0;k<240&&s<=T0();k++){const n=addMon(s,tm.m);out.push({from:s,to:addD(n,-1)});s=n}return out}
/* the most employees on one day of the period: joined on or before it and not yet left */
function peak(cid,from,to){const es=PB.emps.filter(e=>e.client_id===cid).map(e=>({s:e.doj||String(e.created_at||'').slice(0,10),e:e.lwd||(e.active?'9999-12-31':String(e.updated_at||'').slice(0,10))}));
  let best=0,day=from;const end=to<T0()?to:T0();for(let d=from;d<=end;d=addD(d,1)){const n=es.filter(x=>x.s&&x.s<=d&&d<=x.e).length;if(n>best){best=n;day=d}}return{n:best,day}}
function sellerOf(){const co=PB.co;return{legal:co.legal||'',trade:co.trade||'',address:co.address||'',state:co.state||'',pin:co.pin||'',gstin:co.gstin||'',pan:co.pan||'',bank:co.bank||{}}}
function calc(c,tm,p,prev,withSetup){const co=PB.co, b=prof(c), rate=+(co.gst!=null&&co.gst!==''?co.gst:18), lines=[];
  lines.push({k:'base',label:`Mirror-HR subscription, base fee (${tm.cycle}, up to ${tm.incl} employees), ${fd(p.from)} to ${fd(p.to)}`,amt:tm.base});
  let pk=null;if(prev&&tm.rate){pk=peak(c.id,prev.from,prev.to);const n=Math.max(0,pk.n-tm.incl);if(n)lines.push({k:'extra',label:`Extra employees, ${fd(prev.from)} to ${fd(prev.to)}: peak ${pk.n} (on ${fd(pk.day)}) − limit ${tm.incl} = ${n} × ${tm.m} month(s) × ${money(tm.rate)}`,amt:n*tm.m*tm.rate,n,from:prev.from,to:prev.to})}
  if(withSetup&&tm.setup)lines.push({k:'setup',label:'One-time setup and implementation',amt:tm.setup});
  const taxable=Math.round(lines.reduce((a,l)=>a+l.amt,0)*100)/100, same=!!b.state&&b.state===co.state;
  const tax=same?{cgst:Math.round(taxable*rate/200),sgst:Math.round(taxable*rate/200),igst:0}:{cgst:0,sgst:0,igst:Math.round(taxable*rate/100)};
  return{taxable,...tax,total:Math.round(taxable+tax.cgst+tax.sgst+tax.igst),data:{lines,rate,sac:co.sac||'',place:b.state||'',buyer:b,seller:sellerOf(),peak:pk,plan:tm.plan,cycle:tm.cycle,quote:tm.q.no}}}
/* the cycles that are due and not yet issued or skipped, worked out fresh each time */
function drafts(){const out=[];PB.cl.filter(c=>c.status==='active').forEach(c=>{const tm=terms(c);if(!tm)return;const cs=cycles(c,tm), kept=PB.inv.filter(i=>i.client_id===c.id&&i.status!=='cancelled');
  let setupDone=kept.some(i=>i.status==='issued'&&((i.data||{}).lines||[]).some(l=>l.k==='setup'));
  cs.forEach((p,ix)=>{if(kept.some(i=>i.period_from===p.from))return;const d=calc(c,tm,p,ix?cs[ix-1]:null,!setupDone);if(tm.setup)setupDone=true;
    out.push({id:'d|'+c.id+'|'+p.from,draft:true,client_id:c.id,period_from:p.from,period_to:p.to,inv_date:T0(),due_date:addD(T0(),+PB.co.payDays||15),...d})})});return out}
const paidOf=i=>PB.pay.filter(p=>p.invoice_id===i.id).reduce((a,p)=>a+(+p.amount)+(+p.tds),0);
function stOf(i){if(i.draft)return'draft';if(i.status!=='issued')return i.status;const bal=+i.total-paidOf(i);if(bal<=0.5)return'paid';if(i.due_date<T0())return'overdue';return paidOf(i)>0?'part':'issued'}
const STL={draft:['Draft','ड्राफ़्ट',''],issued:['Issued','जारी','p-teal'],part:['Part paid','आंशिक भुगतान','p-warn'],paid:['Paid','भुगतान हुआ','p-ok'],overdue:['Overdue','समय निकला','p-bad'],skipped:['Skipped','छोड़ा',''],cancelled:['Cancelled','रद्द','']};
const pill=s=>`<span class="pill ${STL[s][2]}">${L(STL[s][0],STL[s][1])}</span>`;
const clName=id=>{const c=PB.cl.find(x=>x.id===id);return c?c.name:'?'};
const sellerGaps=()=>{const co=PB.co, g=[];if(!co.legal)g.push(L('legal name','कानूनी नाम'));if(!co.gstin)g.push('GSTIN');if(!co.state)g.push(L('state','राज्य'));if(!co.sac)g.push('SAC');return g};
/* ---------- the invoice paper (the page and the PDF use the same) ---------- */
function paper(i,forPdf){const d=i.data||{}, s=d.seller||{}, b=d.buyer||{}, E=esc, st=stOf(i), paid=paidOf(i), bal=+i.total-paid, r=d.rate||18;
  const row=(a,v,cls)=>`<tr${cls?` class="${cls}"`:''}><td colspan="2">${a}</td><td style="text-align:right;white-space:nowrap">${money(v)}</td></tr>`;
  return `<div class="pbp"><div class="pbh"><div><b style="font-size:16px">${E(s.legal)}</b>${s.trade?` <span style="color:var(--muted,#666)">(${E(s.trade)})</span>`:''}<br><small>${E([s.address,s.pin].filter(Boolean).join(' - '))}, ${E(s.state)}<br>GSTIN <b>${E(s.gstin)}</b>${s.pan?' · PAN '+E(s.pan):''}</small></div>
   <div style="text-align:right"><b style="font-size:16px">TAX INVOICE</b><br><b style="font-family:ui-monospace,monospace">${i.draft?'DRAFT':E(i.no||'')}</b><br><small>Date ${fd(i.inv_date)} · Due ${fd(i.due_date)}</small></div></div>
   <div class="pbtwo"><div><small style="color:var(--muted,#666)">Bill to</small><br><b>${E(b.legal)}</b><br>${E([b.address,b.pin].filter(Boolean).join(' - '))}<br>${b.gstin?`GSTIN <b>${E(b.gstin)}</b>`:'<span style="color:#a3352a">GSTIN not given (unregistered)</span>'}</div>
   <div><small style="color:var(--muted,#666)">Place of supply</small><br><b>${E(d.place||'')}</b>${GSTC[d.place]?` (${GSTC[d.place]})`:''}<br><small style="color:var(--muted,#666)">Period</small> ${fd(i.period_from)} to ${fd(i.period_to)}<br><small style="color:var(--muted,#666)">Quotation</small> ${E(d.quote||'')}${d.plan?' · '+E(d.plan):''}</div></div>
   <table class="pbt"><thead><tr><th>Description</th><th>SAC</th><th style="text-align:right">Amount</th></tr></thead><tbody>
   ${(d.lines||[]).map(l=>`<tr><td>${E(l.label)}</td><td>${E(d.sac||'')}</td><td style="text-align:right;white-space:nowrap">${money(l.amt)}</td></tr>`).join('')}
   ${row('Taxable value',i.taxable)}${+i.igst?row(`IGST ${r}%`,i.igst):row(`CGST ${r/2}%`,i.cgst)+row(`SGST ${r/2}%`,i.sgst)}${row('<b>Total</b>',i.total,'pbtot')}</tbody></table>
   <p style="margin:8px 0 0"><i>Rupees ${E(words(Math.round(+i.total)))} only</i></p>
   ${!forPdf&&paid?`<p style="margin:6px 0 0">${L('Received','मिला')}: <b>${money(paid)}</b> · ${L('Balance','बाकी')}: <b style="color:${bal>0.5?'var(--bad)':'var(--teal)'}">${money(Math.max(0,bal))}</b></p>`:''}
   ${s.bank&&(s.bank.acc||s.bank.name)?`<p style="margin:10px 0 0;font-size:12px">Bank: ${E(s.bank.name||'')} · A/c ${E(s.bank.holder||'')} ${E(s.bank.acc||'')} · IFSC ${E(s.bank.ifsc||'')}</p>`:''}
   <p style="margin:6px 0 0;font-size:12px;color:var(--muted,#666)">Payment is due by ${fd(i.due_date)}. This is a computer-generated invoice.${st==='cancelled'?' CANCELLED: '+E(i.cancel_reason||''):''}</p></div>`}
const PSTY='.pbp{background:var(--surface,#fff);border:1px solid var(--line,#ddd);border-radius:8px;padding:18px 20px;font-size:13px}.pbh{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;border-bottom:2px solid var(--teal,#0e5a4c);padding-bottom:10px;margin-bottom:10px}.pbtwo{display:grid;grid-template-columns:repeat(auto-fit,minmax(14em,1fr));gap:12px;margin-bottom:10px}.pbt{width:100%;border-collapse:collapse}.pbt th,.pbt td{text-align:left;padding:7px 6px;border-bottom:1px solid var(--line,#ddd);vertical-align:top}.pbt th{font-size:12px;color:var(--muted,#666)}.pbtot td{font-weight:700;border-top:2px solid currentColor}.pbg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;align-items:start}@media(max-width:900px){.pbg{grid-template-columns:minmax(0,1fr)}}';
function pdf(i){const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(i.no||'Invoice')}</title><style>body{font:13px/1.5 Arial,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#111}${PSTY}.pbp{border:0;padding:0}</style></head><body>${paper(i,true)}<script>setTimeout(()=>print(),300)<\/script></body></html>`;
  try{window.open(URL.createObjectURL(new Blob([html],{type:'text/html'})),'_blank')}catch(e){toast(e.message)}}
/* ---------- the Billing page ---------- */
const head=()=>`<div class="page-h"><div><h1>${L('Billing','बिलिंग')}</h1><p>${L('Each cycle is worked out from the accepted quotation. Look at the draft and issue it; the number is given on issue.','हर साइकिल का बिल स्वीकृत कोटेशन से बनता है। ड्राफ़्ट देखकर जारी करें; नंबर जारी करते समय लगता है।')}</p></div></div>`;
function page(){if(!PB.loaded){if(!PB.busy)pbLoad().then(render);return head()+`<div class="card">${L('Loading…','लोड हो रहा है…')}</div>`}
  if(PB.err)return head()+`<div class="card"><p class="pill p-bad" style="display:block;white-space:normal">${L('Billing could not load: ','बिलिंग लोड नहीं हुई: ')}${esc(PB.err)}</p></div>`;
  const ds=drafts(), all=[...ds,...PB.inv], t0=T0(), mk=t0.slice(0,7), fyS=(+t0.slice(5,7)>=4?t0.slice(0,4):String(+t0.slice(0,4)-1))+'-04-01';
  const iss=PB.inv.filter(i=>i.status==='issued'), bal=i=>Math.max(0,+i.total-paidOf(i));
  const k=(l,v,col)=>`<div class="card" style="padding:10px 14px;margin:0"><small style="color:var(--muted)">${l}</small><b style="display:block;font-size:22px;white-space:nowrap;${col?'color:'+col:''}">${v}</b></div>`;
  const F=[['all',L('All','सब')],['draft',L('Draft','ड्राफ़्ट')],['due',L('Due','बाकी')],['overdue',L('Overdue','समय निकला')],['paid',L('Paid','भुगतान हुआ')]];
  const ok=i=>{const s=stOf(i);return PB.f==='all'||s===PB.f||(PB.f==='due'&&['issued','part','overdue'].includes(s))};
  const list=all.filter(ok).sort((a,b)=>(a.draft?0:1)-(b.draft?0:1)||(a.period_from<b.period_from?1:-1));
  if(!all.some(i=>i.id===PB.sel))PB.sel=(list[0]||{}).id||null;
  const noTerms=PB.cl.filter(c=>c.status==='active'&&!terms(c)), gaps=sellerGaps();
  return head()+`${gaps.length?`<p class="pill p-warn" style="display:block;white-space:normal;margin-bottom:10px">${L('Our details are missing: ','हमारी जानकारी अधूरी है: ')}${gaps.join(', ')}. ${L('An invoice cannot be issued until you fill them in','इन्हें भरे बिना इनवॉइस जारी नहीं होगा')} <a href="#" data-pbour>${L('Enquiries → Our details','इन्क्वायरी → हमारी जानकारी')}</a>.</p>`:''}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(10em,1fr));gap:10px;margin-bottom:14px">${k(L('Billed this month','इस महीने बिल'),money(iss.filter(i=>(i.inv_date||'').startsWith(mk)).reduce((a,i)=>a+(+i.total),0)))}${k(L('Received this FY','इस साल मिला'),money(PB.pay.filter(p=>p.paid_on>=fyS).reduce((a,p)=>a+(+p.amount)+(+p.tds),0)))}${k(L('Due','बाकी'),money(iss.reduce((a,i)=>a+bal(i),0)),'#9a6a00')}${k(L('Overdue','समय निकला'),money(iss.filter(i=>stOf(i)==='overdue').reduce((a,i)=>a+bal(i),0)),'var(--bad)')}${k(L('Drafts to issue','जारी करने बाकी'),ds.length)}</div>
  <div class="pbg"><div style="min-width:0"><div class="card tw"><div class="tools" style="flex-wrap:wrap">${F.map(([x,l])=>`<button class="btn ${PB.f===x?'btn-p':'btn-o'} btn-s" data-pbf="${x}">${l}</button>`).join('')}</div>
   <table class="tbl"><thead><tr><th>${L('Invoice','इनवॉइस')}</th><th>${L('Client','क्लाइंट')}</th><th>${L('Period','अवधि')}</th><th style="text-align:right">${L('Total','कुल')}</th><th>${t('status')}</th></tr></thead><tbody>
   ${list.map(i=>`<tr data-pbsel="${esc(i.id)}" style="cursor:pointer;${i.id===PB.sel?'background:var(--teal-l,#e2f1eb)':''}"><td style="white-space:nowrap;font-family:ui-monospace,monospace">${i.draft?L('(draft)','(ड्राफ़्ट)'):esc(i.no||'—')}</td><td>${esc(clName(i.client_id))}</td><td style="white-space:nowrap">${fd(i.period_from)}</td><td style="text-align:right;white-space:nowrap">${i.status==='skipped'?'—':money(i.total)}</td><td>${pill(stOf(i))}</td></tr>`).join('')||`<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:18px">${L('Nothing here','यहाँ कुछ नहीं')}</td></tr>`}</tbody></table></div>
   ${noTerms.length?`<div class="card"><b>${L('Active clients without billing terms','बिना बिलिंग शर्तों वाले चालू क्लाइंट')}</b><br><small style="color:var(--muted)">${L('No accepted quotation, so no bill is worked out: ','कोई स्वीकृत कोटेशन नहीं, इसलिए बिल नहीं बनता: ')}${noTerms.map(c=>esc(c.name)).join(', ')}</small></div>`:''}
   <div class="card"><small style="color:var(--muted)">${L('Base fee of the cycle from the quotation. Extra employees: the peak headcount of the previous cycle above the plan limit. Setup charge on the first invoice. Same state: CGST + SGST, another state: IGST. Billing starts the day after the trial ends; change it in the client\'s Details → Plan.','बेस फ़ीस कोटेशन से। अतिरिक्त कर्मचारी: पिछली साइकिल की पीक गिनती में प्लान सीमा से ऊपर। सेटअप चार्ज पहले इनवॉइस में। एक ही राज्य: CGST + SGST, दूसरा राज्य: IGST। बिलिंग ट्रायल ख़त्म होने के अगले दिन से; क्लाइंट के विवरण → प्लान में बदलें।')}</small></div></div>
  <div style="min-width:0">${PB.sel?invPanel(all.find(i=>i.id===PB.sel)):''}</div></div>`}
function invPanel(i){if(!i)return'';const s=stOf(i), pays=PB.pay.filter(p=>p.invoice_id===i.id), canIssue=!sellerGaps().length&&(i.data||{}).buyer&&(i.data.buyer.state);
  const btn=[];if(s==='draft'){btn.push(`<button class="btn btn-p" data-pbissue ${canIssue?'':'disabled'}>${L('Issue (give number)','जारी करें (नंबर लगाएँ)')}</button>`,`<button class="btn btn-o" data-pbskip>${L('Billed outside: skip','बाहर बिल हुआ: छोड़ें')}</button>`)}
  if(['issued','part','overdue'].includes(s))btn.push(`<button class="btn btn-p" data-pbpay>+ ${L('Payment','भुगतान')}</button>`);
  if(!i.draft&&i.status==='issued')btn.push(`<button class="btn btn-o" data-pbpdf>PDF</button>`,`<button class="btn btn-o btn-d" data-pbcancel>${L('Cancel invoice','इनवॉइस रद्द')}</button>`);
  if(i.status==='skipped')btn.push(`<button class="btn btn-o" data-pbcancel>${L('Undo skip','छोड़ना वापस')}</button>`);
  const b=(i.data||{}).buyer||{}, warn=[];if(i.draft&&!b.state)warn.push(L('The client\'s state is empty: fill it in the client\'s Details.','क्लाइंट का राज्य ख़ाली है: क्लाइंट के विवरण में भरें।'));if(i.draft&&!b.gstin)warn.push(L('The client has no GSTIN; the invoice goes as unregistered.','क्लाइंट का GSTIN नहीं है; इनवॉइस बिना रजिस्ट्रेशन के जाएगा।'));
  if(b.gstin&&b.state&&GSTC[b.state]&&b.gstin.slice(0,2)!==GSTC[b.state])warn.push(L('The GSTIN state code does not match the state.','GSTIN का राज्य कोड राज्य से मेल नहीं खाता।'));
  return `<div class="tools" style="flex-wrap:wrap;justify-content:space-between"><h3 style="margin:0">${esc(clName(i.client_id))} ${pill(s)}</h3><div class="tools" style="flex-wrap:wrap">${btn.join('')}</div></div>
   ${warn.map(w=>`<p class="pill p-warn" style="display:block;white-space:normal;margin:0 0 8px">${w}</p>`).join('')}
   ${i.status==='skipped'?`<div class="card">${L('This cycle was billed outside the app','यह साइकिल ऐप के बाहर बिल हुई')}: <b>${esc(i.note||'')}</b><br><small style="color:var(--muted)">${fd(i.period_from)} – ${fd(i.period_to)}</small></div>`:paper(i)}
   ${(i.data||{}).peak&&i.draft?`<small style="color:var(--muted);display:block;margin-top:6px">${L('Peak counted from joining and last working dates of the client\'s employees.','पीक क्लाइंट के कर्मचारियों की जॉइनिंग और आख़िरी कार्यदिवस से गिना गया।')}</small>`:''}
   ${pays.length?`<div class="card tw" style="margin-top:12px"><b>${L('Payments','भुगतान')}</b><table class="tbl"><tbody>${pays.map(p=>`<tr><td>${fd(p.paid_on)}</td><td>${esc(p.mode||'')} ${esc(p.ref||'')}</td><td style="text-align:right;white-space:nowrap">${money(p.amount)}${+p.tds?` <small style="color:var(--muted)">+ TDS ${money(p.tds)}</small>`:''}</td><td style="text-align:right"><button class="btn btn-o btn-s btn-d" data-pbpdel="${p.id}" title="${L('Remove','हटाएँ')}">✕</button></td></tr>`).join('')}</tbody></table></div>`:''}`}
/* ---------- actions ---------- */
async function reload(sel){PB.loaded=false;await pbLoad();if(sel)PB.sel=sel;render()}
const cur=()=>[...drafts(),...PB.inv].find(i=>i.id===PB.sel);
function issue(){const i=cur();if(!i||!i.draft)return;openModal(`<h3>${L('Issue invoice','इनवॉइस जारी करें')} · ${esc(clName(i.client_id))}</h3><p style="font-size:13px">${fd(i.period_from)} – ${fd(i.period_to)} · <b>${money(i.total)}</b> ${L('with GST','GST सहित')}.<br>${L('The next number is given now. An issued invoice cannot be changed; it can only be cancelled.','अगला नंबर अभी लगेगा। जारी इनवॉइस बदला नहीं जा सकता, सिर्फ़ रद्द हो सकता है।')}</p><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${L('Issue','जारी करें')}</button></div>`,
  async(f,close,bg)=>{const x=await sb().rpc('platform_issue_invoice',{p:{client_id:i.client_id,period_from:i.period_from,period_to:i.period_to,inv_date:T0(),data:i.data,taxable:i.taxable,cgst:i.cgst,sgst:i.sgst,igst:i.igst,total:i.total}});
   if(x.error)return bg.querySelector('#me').textContent=x.error.message;close();toast(L('Issued ','जारी ')+(x.data&&x.data.no||''));reload(x.data&&x.data.id)})}
function reasonModal(title,okL,fn){openModal(`<h3>${title}</h3><label>${L('Reason','कारण')} *</label><input class="inp" name="why" maxlength="200"><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${okL}</button></div>`,
  async(f,close,bg)=>{const why=(new FormData(f).get('why')||'').trim();if(!why)return bg.querySelector('#me').textContent=L('A reason is required','कारण ज़रूरी है');const x=await fn(why);if(x.error)return bg.querySelector('#me').textContent=x.error.message;close();toast(t('saved'));reload()})}
function payModal(){const i=cur();if(!i)return;const due=Math.max(0,+i.total-paidOf(i));openModal(`<h3>${L('Payment','भुगतान')} · ${esc(i.no)}</h3><p style="font-size:13px;color:var(--muted)">${L('Balance','बाकी')} ${money(due)}</p>
  <div class="fgrid"><div><label>${L('Amount received (₹)','मिली रकम (₹)')} *</label><input class="inp" type="number" min="0" step="0.01" name="amt" value="${due}"></div><div><label>${L('TDS cut by the client (₹)','क्लाइंट ने काटा TDS (₹)')}</label><input class="inp" type="number" min="0" step="0.01" name="tds" value="0"></div>
  <div><label>${L('Date','तारीख़')} *</label><input class="inp" type="date" name="dt" value="${T0()}" max="${T0()}"></div><div><label>${L('Mode','माध्यम')}</label><select class="inp" name="mode"><option>NEFT / RTGS</option><option>UPI</option><option>Cheque</option><option>Cash</option></select></div>
  <div><label>${L('UTR / cheque no.','UTR / चेक नंबर')}</label><input class="inp" name="ref" maxlength="40"></div></div><div id="me" style="color:var(--bad);font-size:12px"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button></div>`,
  async(f,close,bg)=>{const v=Object.fromEntries(new FormData(f)), a=+v.amt||0, td=+v.tds||0, er=m=>bg.querySelector('#me').textContent=m;if(a<0||td<0||a+td<=0)return er(L('Write the amount','रकम लिखें'));if(!v.dt)return er(L('Choose the date','तारीख़ चुनें'));if(a+td>due+0.5)return er(L('More than the balance','बाकी से ज़्यादा'));
   const x=await sb().from('platform_payments').insert({invoice_id:i.id,amount:a,tds:td,paid_on:v.dt,mode:v.mode,ref:(v.ref||'').trim()||null});if(x.error)return er(x.error.message);close();toast(t('saved'));reload()})}
/* ---------- client details window ---------- */
/* one page: company and GST, contact, plan and billing, modules and admins, bills. It opens read-only; Edit turns the client's own details into fields */
let DET={id:null,edit:false};
try{window.viewReset(DET)}catch(e){}
const DSTY='.pbd{max-width:960px!important;padding-bottom:0!important}.pbd .acts{position:sticky;bottom:0;background:var(--card);margin:12px -22px 0;padding:12px 22px;border-top:1px solid var(--line);z-index:1}.pbdg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin-top:12px}.pbds{border:1px solid var(--line);border-radius:10px;padding:12px 14px;min-width:0}.pbds h4{margin:0 0 8px;font-size:13px;color:var(--teal,#0e5a4c)}.pbkv{display:grid;grid-template-columns:minmax(8em,auto) minmax(0,1fr);gap:6px 12px;font-size:13px;align-items:baseline}.pbkv>span{color:var(--muted)}.pbkv>b{font-weight:600;overflow-wrap:anywhere}.pbkv .inp{margin:0;padding:6px 9px}.pbds .pbw{grid-column:1/-1}@media(max-width:720px){.pbdg{grid-template-columns:minmax(0,1fr)}.pbkv{grid-template-columns:minmax(0,1fr)}.pbkv>span{margin-top:4px}}';
function detBody(){const c=PB.cl.find(x=>x.id===DET.id);if(!c)return'';const p=prof(c), tm=terms(c), E=esc, ED=DET.edit;
  const miss=`<i style="color:var(--bad);font-style:normal">${L('not filled','नहीं भरा')}</i>`;
  const f=(k,l,o={})=>`<span>${l}${o.req&&ED?' *':''}</span>${ED?`<input class="inp" name="${k}" value="${E(p[k])}" ${o.max?`maxlength="${o.max}"`:''} ${o.up?'style="text-transform:uppercase"':''} ${o.type?`type="${o.type}"`:''}>`:`<b>${p[k]?E(p[k]):(o.req?miss:'—')}</b>`}`;
  const ro=(l,v)=>`<span>${l}</span><b>${v}</b>`;
  const stSel=ED?`<select class="inp" name="state"><option value="">—</option>${(window.INDIA_STATES||Object.keys(GSTC)).map(s=>`<option ${s===p.state?'selected':''}>${E(s)}</option>`).join('')}</select>`:`<b>${p.state?E(p.state)+(GSTC[p.state]?` <small style="color:var(--muted)">(${GSTC[p.state]})</small>`:''):miss}</b>`;
  const gstBad=p.gstin&&p.state&&GSTC[p.state]&&p.gstin.slice(0,2)!==GSTC[p.state];
  const ad=((LIVE.cl||{}).admins||{})[c.id]||[], mods=(c.modules||[]).map(id=>{const m=MODS.find(x=>x.id===id);return m?L(...m.name):id});
  const xs=[...drafts(),...PB.inv].filter(i=>i.client_id===c.id), bal=xs.filter(i=>!i.draft&&i.status==='issued').reduce((a,i)=>a+Math.max(0,+i.total-paidOf(i)),0);
  const stCls=c.status==='active'?'p-ok':c.status==='suspended'?'p-bad':'p-warn';
  return `<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start"><div><h3 style="margin:0;font-size:20px">${E(c.name)}</h3><small style="color:var(--muted)">${L('Company code','कंपनी कोड')} <b style="font-family:ui-monospace,monospace">${E(String(c.code||'').toUpperCase())}</b> · ${enqOf(c.id)?L('Came from an enquiry','इन्क्वायरी से आया'):L('Made directly','सीधे बना')}</small></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill ${stCls}">${E(c.status)}</span>${pbMissing(c)?`<span class="pill p-warn">${L('Details missing','विवरण अधूरा')}</span>`:''}${ED?`<span class="pill p-teal">${L('Editing','बदल रहे हैं')}</span>`:''}</div></div>
   <div class="pbdg">
    <div class="pbds"><h4>${L('Company & GST','कंपनी और GST')}</h4><div class="pbkv">${f('legal',L('Legal name','कानूनी नाम'),{req:1,max:150})}${f('gstin','GSTIN',{req:1,max:15,up:1})}${f('pan','PAN',{max:10,up:1})}<span>${L('State (place of supply)','राज्य (आपूर्ति का स्थान)')}${ED?' *':''}</span>${stSel}${f('address',L('Billing address','बिलिंग पता'),{req:1,max:300})}${f('pin','PIN',{max:6})}</div>
     ${gstBad?`<p class="pill p-warn" style="display:block;white-space:normal;margin:8px 0 0">${L('The GSTIN state code does not match the state.','GSTIN का राज्य कोड राज्य से मेल नहीं खाता।')}</p>`:''}</div>
    <div class="pbds"><h4>${L('Plan & billing','प्लान और बिलिंग')}</h4>${tm?`<div class="pbkv">${ro(L('Plan · cycle','प्लान · साइकिल'),E((tm.plan?tm.plan+' · ':'')+tm.cycle))}${ro(L('Base fee per cycle','बेस फ़ीस प्रति साइकिल'),money(tm.base))}${ro(L('Plan limit','प्लान सीमा'),tm.incl+' '+L('employees','कर्मचारी'))}${ro(L('Extra rate','अतिरिक्त दर'),tm.rate?money(tm.rate)+' '+L('/ employee / month','/ कर्मचारी / माह'):'—')}${ro(L('Setup charge','सेटअप चार्ज'),tm.setup?money(tm.setup):'—')}${ro(L('Quotation','कोटेशन'),E(tm.q.no))}${ro(L('Trial','ट्रायल'),c.trial_end?fd(c.trial_start)+' – '+fd(c.trial_end):'—')}
      <span>${L('Billing starts on','बिलिंग शुरू')}</span>${ED?`<input class="inp" type="date" name="billFrom" value="${E(billFrom(c))}">`:`<b>${fd(billFrom(c))}</b>`}</div>`
      :`<p style="color:var(--muted);margin:0;font-size:13px">${L('No accepted quotation, so there are no billing terms. Make one in Enquiries.','कोई स्वीकृत कोटेशन नहीं, इसलिए बिलिंग शर्तें नहीं हैं। इन्क्वायरी में बनाएँ।')}</p>`}</div>
    <div class="pbds"><h4>${L('Contact','संपर्क')}</h4><div class="pbkv">${f('person',L('Contact person','संपर्क व्यक्ति'),{max:100})}${f('mobile',L('Mobile','मोबाइल'),{max:15})}${f('email',L('Email (bills go here)','ईमेल (बिल यहाँ)'),{max:120,type:'email'})}${f('signer',L('Agreement signer','एग्रीमेंट पर साइन करने वाला'),{max:100})}</div></div>
    <div class="pbds"><h4>${L('Modules & admins','मॉड्यूल और एडमिन')}</h4><div class="pbkv">${ro(L('Employees','कर्मचारी'),((((LIVE.cl||{}).counts||{})[c.id]||0)+' / '+c.employee_limit)+' <small style="color:var(--muted)">'+L('active / limit','चालू / सीमा')+'</small>')}${ro(L('Modules','मॉड्यूल'),E(mods.join(', ')||'—'))}${ro(L('Admins','एडमिन'),ad.map(a=>E(a.code+' '+a.name)).join('<br>')||'—')}</div>
     <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><button type="button" class="btn btn-o btn-s" data-pbpw>🔑 ${L('Admin password reset','एडमिन पासवर्ड रीसेट')}</button>${ad.length<2?`<span class="pill p-warn">${ad.length?L('Only 1 admin','सिर्फ़ 1 एडमिन'):L('No admin','कोई एडमिन नहीं')}</span>`:''}</div></div>
    <div class="pbds pbw" style="grid-column:1/-1"><h4>${L('Bills','बिल')}${bal?` <span class="pill p-warn" style="margin-left:6px">${L('Balance','बाकी')} ${money(bal)}</span>`:''}</h4>${xs.length?`<div class="tw" style="overflow-x:auto"><table class="tbl"><thead><tr><th>${L('Invoice','इनवॉइस')}</th><th>${L('Period','अवधि')}</th><th style="text-align:right">${L('Total','कुल')}</th><th>${t('status')}</th><th></th></tr></thead><tbody>${xs.map(i=>`<tr><td style="font-family:ui-monospace,monospace;white-space:nowrap">${i.draft?L('(draft)','(ड्राफ़्ट)'):E(i.no||'—')}</td><td style="white-space:nowrap">${fd(i.period_from)} – ${fd(i.period_to)}</td><td style="text-align:right;white-space:nowrap">${i.status==='skipped'?'—':money(i.total)}</td><td>${pill(stOf(i))}</td><td style="text-align:right"><button type="button" class="btn btn-o btn-s" data-pbgo="${E(i.id)}">${L('Open','खोलें')}</button></td></tr>`).join('')}</tbody></table></div>`:`<p style="color:var(--muted);margin:0;font-size:13px">${L('No bill yet.','अभी कोई बिल नहीं।')}</p>`}</div>
   </div>
   <div id="me" style="color:var(--bad);font-size:12px;margin-top:8px"></div>
   <div class="acts">${ED?`<button type="button" class="btn btn-o" data-pbview>${t('cancel')}</button><button class="btn btn-p">${t('save')}</button>`:`<button type="button" class="btn btn-o" data-close>${L('Close','बंद करें')}</button><button type="button" class="btn btn-p" data-pbedit>✎ ${L('Edit','बदलें')}</button>`}</div>`}
const detDraw=()=>{const w=document.getElementById('pbDet');if(w)w.innerHTML=detBody()};
async function detOpen(id){if(!PB.loaded)await pbLoad();DET={id,edit:false};const bg=openModal(`<div id="pbDet">${detBody()}</div>`,async(f,close,bg)=>{
  if(!DET.edit)return;const c=PB.cl.find(x=>x.id===DET.id), v=Object.fromEntries(new FormData(f)), er=m=>bg.querySelector('#me').textContent=m, np={...(c.profile||{})};
  FIELDS.forEach(k=>{if(k in v)np[k]=String(v[k]||'').trim()});np.gstin=(np.gstin||'').toUpperCase();np.pan=(np.pan||'').toUpperCase();if(v.billFrom)np.billFrom=v.billFrom;
  if(!np.legal)return er(L('The legal name is needed','कानूनी नाम ज़रूरी है'));if(np.gstin&&!/^\d{2}[A-Z0-9]{13}$/.test(np.gstin))return er(L('GSTIN must be 15 characters, starting with the 2-digit state code','GSTIN 15 अक्षर का हो, शुरुआत 2 अंकों के राज्य कोड से'));if(np.pan&&!/^[A-Z]{5}\d{4}[A-Z]$/.test(np.pan))return er(L('PAN looks wrong','PAN ग़लत लगता है'));if(np.pin&&!/^\d{6}$/.test(np.pin))return er(L('PIN must be 6 digits','PIN 6 अंकों का हो'));
  /* the first save keeps every field seen, so later changes in the enquiry do not change the bill */
  const p=prof(c);FIELDS.forEach(k=>{if(!(k in np))np[k]=p[k]||''});
  const x=await sb().from('clients').update({profile:np}).eq('id',c.id);if(x.error)return er(x.error.message);c.profile=np;try{const r=(LIVE.cl.rows||[]).find(r=>r.id===c.id);if(r)r.profile=np}catch(e){}
  toast(t('saved'));DET.edit=false;detDraw();render()});
  const m=bg.querySelector('.modal');if(m)m.classList.add('pbd');return bg}
window.pbDetails=detOpen;
/* ---------- registration ---------- */
try{PAGES.push('lvbilling');Object.keys(RIGHTS).forEach(r=>RIGHTS[r].lvbilling=r==='platform'?['V','A','E']:[]);
  const at=NAV.findIndex(n=>n.id==='lvclients');NAV.splice(at<0?NAV.length:at+1,0,{id:'lvbilling',ic:'M4 3h16v18l-3-2-3 2-3-2-3 2-4-2zM8 8h8M8 12h8M8 16h5',roles:[],day:'—',built:true});
  Object.assign(T.en,{lvbilling:'Billing'});Object.assign(T.hi,{lvbilling:'बिलिंग'});
  const st=document.createElement('style');st.textContent=PSTY+DSTY;document.head.appendChild(st)}catch(e){console.error('platform billing',e)}
try{const _ph=placeholder;placeholder=function(P){return P==='lvbilling'?page():_ph.apply(this,arguments)}}catch(e){}
try{const _bx=bindExtra;bindExtra=function(){_bx.apply(this,arguments);if(state.role==='platform'&&state.page==='lvclients'&&!PB.loaded&&!PB.busy)pbLoad().then(()=>{if(state.page==='lvclients')render()})}}catch(e){}
document.addEventListener('click',ev=>{const cx=ev.target.closest('#pbDet [data-close]');if(cx){const bg=cx.closest('.modal-bg');if(bg)bg.remove();return}
  const b=ev.target.closest('[data-cldet],[data-pbedit],[data-pbview],[data-pbpw],[data-pbgo],[data-pbf],[data-pbsel],[data-pbissue],[data-pbskip],[data-pbpay],[data-pbpdf],[data-pbcancel],[data-pbpdel],[data-pbour]');if(!b)return;const d=b.dataset;
  if(d.cldet){detOpen(d.cldet);return}
  if('pbedit' in d){DET.edit=true;detDraw();const i=document.querySelector('#pbDet input');if(i)i.focus();return}
  if('pbview' in d){DET.edit=false;detDraw();return}
  if('pbpw' in d){const id=DET.id;const bg=b.closest('.modal-bg');if(bg)bg.remove();if(window.clPwModal)clPwModal(id);return}
  if(d.pbgo){const bg=b.closest('.modal-bg');if(bg)bg.remove();PB.sel=d.pbgo;PB.f='all';state.page='lvbilling';render();return}
  if(state.page!=='lvbilling')return;
  if('pbour' in d){ev.preventDefault();try{ENQ.tab='our'}catch(e){}state.page='enquiries';render();return}
  if(d.pbf){PB.f=d.pbf;render();return}
  if(d.pbsel){PB.sel=d.pbsel;render();return}
  if('pbissue' in d)return issue();
  if('pbpay' in d)return payModal();
  if('pbpdf' in d){const i=cur();if(i)pdf(i);return}
  if('pbskip' in d){const i=cur();if(i)reasonModal(L('Billed outside the app','ऐप के बाहर बिल हुआ')+' · '+esc(clName(i.client_id))+' · '+fd(i.period_from),L('Skip this cycle','यह साइकिल छोड़ें'),why=>sb().rpc('platform_skip_cycle',{p_client:i.client_id,p_from:i.period_from,p_to:i.period_to,p_reason:why}));return}
  if('pbcancel' in d){const i=cur();if(i)reasonModal((i.status==='skipped'?L('Undo skip','छोड़ना वापस'):L('Cancel invoice','इनवॉइस रद्द'))+' · '+esc(i.no||fd(i.period_from)),L('Confirm','पक्का करें'),why=>sb().rpc('platform_cancel_invoice',{p_id:i.id,p_reason:why}));return}
  if(d.pbpdel){if(!confirm(L('Remove this payment?','यह भुगतान हटाएँ?')))return;sb().from('platform_payments').delete().eq('id',d.pbpdel).then(x=>{if(x.error)return toast(x.error.message);toast(t('saved'));reload()});return}});
})();
