/* Builds the Mirror-HR marketing website (static files) into ./website. Run: node tools/build-website.js
   Edit the text here, run it again, push. Cloudflare Pages project "mirrorhr-site": output directory "website", no build command. */
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'website');
fs.mkdirSync(OUT, { recursive: true });

const SITE = { name: 'Mirror-HR', base: 'https://mirrorhr.pro', app: 'https://app.mirrorhr.pro', mail: 'support_s@mirrorhr.pro', mobile: '7898046666', wa: '917898046666', owner: 'Welcome Enterprises', place: 'Narayanpur, Chhattisgarh',
  // public (publishable) key: it can only call the one function that adds a lead; it cannot read anything
  sbUrl: 'https://okhikmjugdytahgnddjm.supabase.co', sbKey: 'sb_publishable_2rSs43HfAzKoTbqw5_AQkA_7XzAxMv0' };
const t = (en, hi) => `<span lang="en">${en}</span><span lang="hi">${hi}</span>`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const MODULES = [
  ['ti-clock', 'Time Office', 'टाइम ऑफ़िस', 'Shifts, holidays, attendance import, biometric and API integration, leave and attendance requests.', 'शिफ़्ट, छुट्टियाँ, हाज़िरी इम्पोर्ट, बायोमेट्रिक और API इंटीग्रेशन, छुट्टी और हाज़िरी की अर्ज़ियाँ।'],
  ['ti-currency-rupee', 'Payroll', 'पेरोल', 'Salary run, advance, payments, final settlement and payslips.', 'सैलरी रन, एडवांस, भुगतान, फ़ाइनल सेटलमेंट और पे-स्लिप।'],
  ['ti-target-arrow', 'Performance (PMS)', 'परफ़ॉर्मेंस (PMS)', 'KPI engine, evaluation, audits, surveys, career growth, letters, business data and the import centre.', 'KPI इंजन, मूल्यांकन, ऑडिट, सर्वे, करियर ग्रोथ, पत्र, बिज़नेस डेटा और इम्पोर्ट सेंटर।'],
  ['ti-user-plus', 'Recruitment', 'भर्ती', 'From requisition to employee: interviews and offers.', 'माँग से कर्मचारी तक: इंटरव्यू और ऑफ़र।'],
  ['ti-users', 'Workforce registers', 'वर्कफ़ोर्स रजिस्टर', 'Manpower plan, attrition, uniform and ID card, onboarding and KYC.', 'मैनपावर प्लान, एट्रिशन, यूनिफ़ॉर्म और ID कार्ड, ऑनबोर्डिंग और KYC।'],
  ['ti-gavel', 'Decision register', 'निर्णय रजिस्टर', 'Meetings, decisions and approvals in one place.', 'मीटिंग, निर्णय और मंज़ूरी, एक ही जगह।'],
  ['ti-school', 'Training and Development', 'ट्रेनिंग और डेवलपमेंट', 'Training calendar, tests, viva and on-the-job training.', 'ट्रेनिंग कैलेंडर, टेस्ट, वाइवा और ऑन-द-जॉब ट्रेनिंग।'],
  ['ti-headset', 'CRM and ER', 'CRM और ER', 'Customer feedback and complaints against managers.', 'ग्राहक फ़ीडबैक और मैनेजर के खिलाफ़ शिकायतें।'],
  ['ti-packages', 'Stock management', 'स्टॉक मैनेजमेंट', 'Month-end stock ageing review that feeds a KPI.', 'महीने के अंत का स्टॉक रिव्यू, जो एक KPI को डेटा देता है।'],
  ['ti-speakerphone', 'Marketing and Promotion', 'मार्केटिंग और प्रमोशन', 'Campaigns, content review and posts.', 'कैंपेन, कंटेंट रिव्यू और पोस्ट।']
];
const PACKS = [
  ['Starter', 'स्टार्टर', ['Time Office', 'Workforce registers'], ['टाइम ऑफ़िस', 'वर्कफ़ोर्स रजिस्टर']],
  ['Business', 'बिज़नेस', ['Time Office', 'Payroll', 'Recruitment', 'Workforce registers'], ['टाइम ऑफ़िस', 'पेरोल', 'भर्ती', 'वर्कफ़ोर्स रजिस्टर']],
  ['Performance', 'परफ़ॉर्मेंस', ['Time Office', 'Performance (PMS)', 'Training', 'CRM and ER', 'Decision register', 'Workforce registers', 'Stock'], ['टाइम ऑफ़िस', 'परफ़ॉर्मेंस', 'ट्रेनिंग', 'CRM और ER', 'निर्णय रजिस्टर', 'वर्कफ़ोर्स रजिस्टर', 'स्टॉक']],
  ['Complete', 'कंप्लीट', ['All 10 modules'], ['सभी 10 मॉड्यूल']]
];

const LOGO = `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7D774"/><stop offset="1" stop-color="#C9A227"/></linearGradient></defs><ellipse cx="20" cy="18" rx="12.5" ry="15" fill="rgba(201,162,39,.14)" stroke="url(#mg)" stroke-width="3"/><path d="M13.5 24l5-6 3.5 3.5 6-8" fill="none" stroke="#F7D774" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 9.5v5M25.5 12h5" stroke="#C9A227" stroke-width="2" stroke-linecap="round"/><path d="M20 33v5" stroke="#C9A227" stroke-width="3" stroke-linecap="round"/></svg>`;

const CSS = `
:root{--g1:#0B4A3B;--g2:#0F6E56;--gold:#C9A227;--ink:#1c2420;--mut:#5b6761;--line:#e3e8e5;--bg:#f6f8f7;--w:#fff}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:"Segoe UI","Nirmala UI","Noto Sans Devanagari",system-ui,-apple-system,Arial,sans-serif;color:var(--ink);background:var(--w);line-height:1.65;font-size:16px}
html[lang="en"] [lang="hi"],html[lang="hi"] [lang="en"]{display:none!important}
a{color:var(--g2);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.96);border-bottom:1px solid var(--line)}
.nav{display:flex;align-items:center;gap:18px;height:62px}
.brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:19px;color:var(--g1)}
.brand:hover{text-decoration:none}.brand small{display:block;font-size:10px;font-weight:500;color:var(--mut);margin-top:-4px}
.nav nav{display:flex;gap:6px;margin-left:12px;flex:1}
.nav nav a{color:var(--ink);padding:6px 10px;border-radius:8px;font-size:15px}
.nav nav a:hover,.nav nav a.on{background:var(--bg);text-decoration:none;color:var(--g2)}
.lang{border:1px solid var(--line);background:var(--w);border-radius:8px;padding:5px 10px;font-size:13px;cursor:pointer;color:var(--ink)}
.btn{display:inline-block;border-radius:10px;padding:10px 18px;font-weight:600;font-size:15px;border:1px solid transparent;cursor:pointer;font-family:inherit}
.btn:hover{text-decoration:none}
.b-gold{background:var(--gold);color:#2B2200}.b-gold:hover{background:#d8b333}
.b-green{background:var(--g2);color:#fff}.b-green:hover{background:var(--g1)}
.b-line{border-color:#6FB5A3;color:#fff}.b-line:hover{background:rgba(255,255,255,.1)}
.b-out{border-color:var(--g2);color:var(--g2);background:var(--w)}
.si{padding:7px 16px;font-size:14px}
.menu{display:none;border:1px solid var(--line);background:var(--w);border-radius:8px;padding:6px 10px;font-size:18px;cursor:pointer}
.hero{background:var(--g1);color:#fff;padding:56px 0}
.hero .wrap{display:grid;grid-template-columns:1.15fr 1fr;gap:40px;align-items:center}
.hero h1{font-size:40px;line-height:1.2;margin:0 0 14px;color:#fff}
.hero p{color:#cde7df;font-size:18px;margin:0 0 22px}.hero .note{font-size:13px;margin:16px 0 0;color:#a9d3c7}
.hero .btn{margin:0 8px 8px 0}
.dash{background:#fff;color:var(--ink);border-radius:14px;padding:16px 18px;box-shadow:0 8px 30px rgba(0,0,0,.25)}
.dash h3{margin:0 0 8px;font-size:15px}.dash .r{display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line);font-size:14px}
.dash .r:first-of-type{border-top:0}.tag{background:#E1F5EE;color:#085041;border-radius:6px;padding:1px 9px;font-size:12px}
.dash small{display:block;color:var(--mut);font-size:11px;margin-top:8px}
section{padding:56px 0}section.alt{background:var(--bg)}
h2{font-size:30px;line-height:1.25;margin:0 0 8px;color:var(--g1)}.lead{color:var(--mut);font-size:17px;margin:0 0 28px;max-width:720px}
.grid{display:grid;gap:16px}.g4{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.g3{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}.g2{grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}
.card{background:var(--w);border:1px solid var(--line);border-radius:14px;padding:20px}
.card i{font-size:28px;color:var(--g2);display:block;margin-bottom:8px}
.card h3{margin:0 0 6px;font-size:18px;color:var(--g1)}.card p{margin:0;color:var(--mut);font-size:15px}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chip{border:1px solid var(--line);background:var(--w);border-radius:20px;padding:5px 14px;font-size:14px}
.step{display:flex;gap:12px}.step .n{flex:none;width:34px;height:34px;border-radius:50%;background:var(--gold);color:#2B2200;display:flex;align-items:center;justify-content:center;font-weight:700}
.step h3{margin:0 0 2px;font-size:17px;color:var(--g1)}.step p{margin:0;color:var(--mut);font-size:15px}
.cta{background:var(--g2);color:#fff;padding:36px 0}.cta .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.cta h2{color:#fff;margin:0;font-size:24px}
.page-h{background:var(--bg);padding:40px 0 28px;border-bottom:1px solid var(--line)}.page-h h1{margin:0 0 6px;font-size:34px;color:var(--g1)}.page-h p{margin:0;color:var(--mut);font-size:17px;max-width:720px}
table{width:100%;border-collapse:collapse;background:var(--w);border:1px solid var(--line);border-radius:12px;overflow:hidden}
th,td{padding:11px 14px;text-align:left;border-bottom:1px solid var(--line);font-size:15px}th{background:var(--bg);color:var(--g1)}
.est{background:var(--w);border:2px solid var(--g2);border-radius:14px;padding:20px}
.est label{display:block;font-size:13px;color:var(--mut);margin:0 0 4px}
.est input,.est select,.form input,.form select,.form textarea{width:100%;padding:10px 12px;border:1px solid #c9d2ce;border-radius:8px;font:inherit;background:#fff;color:var(--ink)}
.est .res{margin-top:14px;padding:14px;background:var(--bg);border-radius:10px;font-size:16px}
.form input[type=radio]{width:auto;margin-right:6px}.fm{margin:0;font-size:14px}.fm.good{color:#0F6E56}.fm.bad{color:#a32d2d}.fm:empty{display:none}
.form{display:grid;gap:12px}.form label{font-size:13px;color:var(--mut);display:block;margin-bottom:3px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pack h3{display:flex;justify-content:space-between;align-items:center}
.pack ul{margin:8px 0 0;padding-left:18px;color:var(--mut);font-size:14px}
.prose{max-width:780px}.prose h2{font-size:21px;margin:26px 0 6px}.prose p,.prose li{color:#34403a;font-size:16px}
footer{background:#0a2e26;color:#b8d3ca;padding:36px 0 20px;font-size:14px}
footer .cols{display:grid;grid-template-columns:2fr 1fr 1fr;gap:24px}footer a{color:#e7f3ef}footer h4{margin:0 0 8px;color:#fff;font-size:15px}
footer ul{list-style:none;margin:0;padding:0}footer li{margin:4px 0}.copy{border-top:1px solid #1f4a3f;margin-top:22px;padding-top:14px;font-size:12px;color:#8fb3a7}
@media(max-width:820px){
.hero .wrap{grid-template-columns:1fr;gap:26px}.hero h1{font-size:31px}
.nav nav{display:none;position:absolute;left:0;right:0;top:62px;background:#fff;border-bottom:1px solid var(--line);flex-direction:column;padding:8px 16px;margin:0}
.nav nav.open{display:flex}.menu{display:block;margin-left:auto}.si{margin-left:0}
.two{grid-template-columns:1fr}footer .cols{grid-template-columns:1fr}h2{font-size:25px}section{padding:40px 0}}
`;

const JS = `
(function(){
  var KEY='mhr_lang';
  function setLang(l){document.documentElement.lang=l;try{localStorage.setItem(KEY,l)}catch(e){}var b=document.getElementById('lang');if(b)b.textContent=l==='en'?'हिं':'EN'}
  var l='en';try{l=localStorage.getItem(KEY)||'en'}catch(e){}if(l!=='en'&&l!=='hi')l='en';setLang(l);
  var b=document.getElementById('lang');if(b)b.onclick=function(){setLang(document.documentElement.lang==='en'?'hi':'en')};
  var m=document.getElementById('menu'),n=document.getElementById('nav');if(m&&n)m.onclick=function(){n.classList.toggle('open')};
  /* pricing estimator: fill the numbers in RATES (rupees per employee per month). null = "contact us". */
  var P=window.MHR_PRICING;
  if(P){
    var emp=document.getElementById('emp'),pk=document.getElementById('pack'),out=document.getElementById('est');
    var upd=function(){
      var e=parseInt(emp.value,10);if(!(e>0)){out.innerHTML='';return}
      var si=-1;for(var i=0;i<P.slabs.length;i++){if(e>=P.slabs[i].min&&(P.slabs[i].max==null||e<=P.slabs[i].max)){si=i;break}}
      var rate=si>=0?P.slabs[si].rate[pk.value]:null,hi=document.documentElement.lang==='hi';
      if(rate==null){out.innerHTML=hi?'इस संख्या के लिए कीमत जानने के लिए हमसे संपर्क करें।':'Contact us for the price for this number of employees.';return}
      var tot=rate*e;out.innerHTML=(hi?'अनुमान: ':'Estimate: ')+'<b>Rs '+tot.toLocaleString('en-IN')+'</b> '+(hi?'प्रति माह':'per month')+' (Rs '+rate+' x '+e+')';
    };
    emp.oninput=upd;pk.onchange=upd;document.getElementById('lang').addEventListener('click',upd);upd();
  }
  /* contact form: saves the lead straight into the Enquiries list of the app (one public function, add only) */
  var f=document.getElementById('cform');
  if(f){
    var v=function(k){return (f.elements[k].value||'').trim()};
    var q=new URLSearchParams(location.search).get('kind');
    if(q==='trial'||q==='demo'||q==='contact'){var rd=f.querySelector('input[name=kind][value='+q+']');if(rd)rd.checked=true}
    var msgEl=document.getElementById('fmsg'),sb=document.getElementById('send');
    var say=function(en,hi,bad){msgEl.className=bad?'fm bad':'fm good';msgEl.innerHTML='<span lang="en">'+en+'</span><span lang="hi">'+hi+'</span>'};
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(!f.checkValidity()){f.reportValidity();return}
      sb.disabled=true;
      var kind=(f.querySelector('input[name=kind]:checked')||{}).value||'demo';
      var p={kind:kind,legal:v('company'),person:v('name'),mobile:v('mobile'),email:v('email'),employees:v('emp'),interest:v('pack'),message:v('msg')};
      fetch('${SITE.sbUrl}/rest/v1/rpc/submit_web_lead',{method:'POST',headers:{'Content-Type':'application/json',apikey:'${SITE.sbKey}',Authorization:'Bearer ${SITE.sbKey}'},body:JSON.stringify({p:p,hp:v('website')})})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
      .then(function(x){
        if(x.ok){f.reset();say('Thank you. We have received your request (reference '+x.j+'). We will call you within one working day.','धन्यवाद। हमें आपका अनुरोध मिल गया है (रेफ़रेंस '+x.j+')। हम एक कार्य दिवस के अंदर आपको फ़ोन करेंगे।',false)}
        else{var m=(x.j&&x.j.message)||'';say((m||'Something went wrong.')+' You can also email ${SITE.mail}.',(m?m+' ':'कुछ गड़बड़ हुई। ')+'आप ${SITE.mail} पर ईमेल भी कर सकते हैं।',true)}
        sb.disabled=false})
      .catch(function(){say('Could not send. Please email ${SITE.mail} or call ${SITE.mobile}.','भेज नहीं पाए। कृपया ${SITE.mail} पर ईमेल करें या ${SITE.mobile} पर फ़ोन करें।',true);sb.disabled=false});
    });
    document.getElementById('wa').onclick=function(){if(!f.checkValidity()){f.reportValidity();return}window.open('https://wa.me/${SITE.wa}?text='+encodeURIComponent('Mirror-HR request\\nName: '+v('name')+'\\nCompany: '+v('company')+'\\nMobile: '+v('mobile')+'\\nEmployees: '+v('emp')+'\\n'+v('msg')),'_blank','noopener')};
  }
})();
`;

function page(file, titleEn, descEn, body, on) {
  const navs = [['features.html', 'Features', 'फ़ीचर्स'], ['pricing.html', 'Pricing', 'प्राइसिंग'], ['free-trial.html', 'Free trial', 'फ्री ट्रायल'], ['contact.html', 'Contact', 'संपर्क']];
  const title = titleEn === 'Mirror-HR' ? 'Mirror-HR | Attendance, leave and payroll in one place' : titleEn + ' | Mirror-HR';
  const url = SITE.base + '/' + (file === 'index.html' ? '' : file);
  const extra = file === 'pricing.html' ? `<script>window.MHR_PRICING=${JSON.stringify(PRICING)};</script>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(descEn)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(descEn)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css"><link rel="stylesheet" href="style.css"></head><body>
<header><div class="wrap nav"><a class="brand" href="index.html">${LOGO}<span>Mirror-HR<small>Grow with clarity</small></span></a>
<nav id="nav">${navs.map(n => `<a href="${n[0]}"${on === n[0] ? ' class="on"' : ''}>${t(n[1], n[2])}</a>`).join('')}</nav>
<button class="lang" id="lang" type="button" aria-label="Language">हिं</button><a class="btn b-green si" href="${SITE.app}">${t('Sign in', 'साइन इन')}</a><button class="menu" id="menu" type="button" aria-label="Menu">&#9776;</button></div></header>
${body}
<footer><div class="wrap"><div class="cols"><div><h4>Mirror-HR</h4><p>${t('A product of ' + SITE.owner + ', ' + SITE.place + '.', SITE.owner + ' का उत्पाद, नारायणपुर, छत्तीसगढ़।')}</p></div>
<div><h4>${t('Pages', 'पेज')}</h4><ul>${navs.map(n => `<li><a href="${n[0]}">${t(n[1], n[2])}</a></li>`).join('')}</ul></div>
<div><h4>${t('Contact', 'संपर्क')}</h4><ul><li><a href="mailto:${SITE.mail}">${SITE.mail}</a></li><li><a href="tel:+91${SITE.mobile}">${SITE.mobile}</a></li><li><a href="privacy.html">${t('Privacy', 'गोपनीयता')}</a> · <a href="terms.html">${t('Terms', 'शर्तें')}</a></li></ul></div></div>
<div class="copy">&copy; ${new Date().getFullYear()} ${SITE.owner}. ${t('All rights reserved.', 'सर्वाधिकार सुरक्षित।')}</div></div></footer>${extra}<script src="site.js"></script></body></html>`;
}

/* ---- pricing: fill the rates here (rupees per employee per month, per pack). null = shown as "Contact us". ---- */
const PRICING = {
  slabs: [
    { min: 1, max: 25, rate: { Starter: null, Business: null, Performance: null, Complete: null } },
    { min: 26, max: 50, rate: { Starter: null, Business: null, Performance: null, Complete: null } },
    { min: 51, max: 100, rate: { Starter: null, Business: null, Performance: null, Complete: null } },
    { min: 101, max: 250, rate: { Starter: null, Business: null, Performance: null, Complete: null } },
    { min: 251, max: null, rate: { Starter: null, Business: null, Performance: null, Complete: null } }
  ]
};
const slabLabel = s => s.max == null ? s.min - 1 + '+' : s.min + ' - ' + s.max;
const cell = r => r == null ? t('Contact us', 'संपर्क करें') : 'Rs ' + r;

const cta = `<div class="cta"><div class="wrap"><h2>${t('Want to see Mirror-HR with your own team?', 'अपनी टीम के साथ Mirror-HR देखना चाहते हैं?')}</h2><a class="btn b-gold" href="contact.html">${t('Book a demo', 'डेमो बुक करें')}</a></div></div>`;

const pages = {};

pages['index.html'] = page('index.html', 'Mirror-HR', 'Mirror-HR is a simple, fast HR system for attendance, leave, payroll and performance, in Hindi and English, for employees, managers and HR.', `
<div class="hero"><div class="wrap"><div>
<h1>${t('Attendance, leave and payroll, all in one place.', 'हाज़िरी, छुट्टी और पेरोल, सब एक जगह।')}</h1>
<p>${t('A simple, fast HR system that works in Hindi and English, for employees, managers and HR.', 'एक सरल और तेज़ HR सिस्टम जो हिंदी और अंग्रेज़ी दोनों में चलता है, कर्मचारियों, मैनेजरों और HR के लिए।')}</p>
<a class="btn b-gold" href="contact.html">${t('Book a demo', 'डेमो बुक करें')}</a><a class="btn b-line" href="free-trial.html">${t('See the free trial', 'फ्री ट्रायल देखें')}</a>
<div class="note">${t('90-day free trial, with your own data.', '90 दिन का फ्री ट्रायल, आपके अपने डेटा के साथ।')}</div></div>
<div class="dash" aria-hidden="true"><h3>${t('Today', 'आज')}</h3>
<div class="r"><span>${t('Present', 'उपस्थित')}</span><b>182</b></div><div class="r"><span>${t('On leave', 'छुट्टी पर')}</span><b>9</b></div><div class="r"><span>${t('Late', 'देर से')}</span><b>6</b></div>
<div class="r"><span>${t('Leave approvals', 'छुट्टी की मंज़ूरी')}</span><span class="tag">4 ${t('pending', 'बाकी')}</span></div><div class="r"><span>${t('Payroll', 'पेरोल')}</span><span class="tag">${t('Ready', 'तैयार')}</span></div>
<small>${t('Sample screen with example numbers.', 'उदाहरण के अंकों वाली नमूना स्क्रीन।')}</small></div></div></div>
<section><div class="wrap"><h2>${t('What you get', 'आपको क्या मिलता है')}</h2><p class="lead">${t('Everything an HR team needs to run people, time and pay, without spreadsheets.', 'लोगों, समय और वेतन को चलाने के लिए HR टीम को जो चाहिए, बिना स्प्रेडशीट के।')}</p>
<div class="grid g4">
<div class="card"><i class="ti ti-clock"></i><h3>${t('Attendance and leave', 'हाज़िरी और छुट्टी')}</h3><p>${t('Shifts, holidays, biometric and mobile attendance, leave requests and approvals.', 'शिफ़्ट, छुट्टियाँ, बायोमेट्रिक और मोबाइल हाज़िरी, छुट्टी की अर्ज़ी और मंज़ूरी।')}</p></div>
<div class="card"><i class="ti ti-currency-rupee"></i><h3>${t('Payroll', 'पेरोल')}</h3><p>${t('Salary run, advances, payments, final settlement and payslips.', 'सैलरी रन, एडवांस, भुगतान, फ़ाइनल सेटलमेंट और पे-स्लिप।')}</p></div>
<div class="card"><i class="ti ti-target-arrow"></i><h3>${t('Performance (KPI)', 'परफ़ॉर्मेंस (KPI)')}</h3><p>${t('A ready KPI library for every function and monthly evaluation.', 'हर फ़ंक्शन के लिए तैयार KPI लाइब्रेरी और मासिक मूल्यांकन।')}</p></div>
<div class="card"><i class="ti ti-users"></i><h3>${t('Hiring to exit', 'भर्ती से एग्ज़िट तक')}</h3><p>${t('Recruitment, onboarding, training and workforce records.', 'भर्ती, ऑनबोर्डिंग, ट्रेनिंग और वर्कफ़ोर्स रिकॉर्ड।')}</p></div>
</div></div></section>
<section class="alt"><div class="wrap"><h2>${t('10 modules. Take only what you need.', '10 मॉड्यूल। उतने लें जितने चाहिए।')}</h2><p class="lead">${t('Start small and add modules as you grow.', 'छोटे से शुरू करें और बढ़ने पर मॉड्यूल जोड़ें।')}</p>
<div class="chips">${MODULES.map(m => `<span class="chip">${t(m[1], m[2])}</span>`).join('')}</div><p style="margin-top:18px"><a class="btn b-out" href="features.html">${t('See all features', 'सभी फ़ीचर्स देखें')}</a></p></div></section>
<section><div class="wrap"><h2>${t('How the free trial works', 'फ्री ट्रायल कैसे चलता है')}</h2><p class="lead">${t('We set it up for you. Your trial days start only when the setup is complete.', 'सेटअप हम करते हैं। ट्रायल के दिन तभी शुरू होते हैं जब सेटअप पूरा हो जाए।')}</p>
<div class="grid g4">
<div class="step"><span class="n">1</span><div><h3>${t('Demo', 'डेमो')}</h3><p>${t('We show you the product.', 'हम आपको प्रोडक्ट दिखाते हैं।')}</p></div></div>
<div class="step"><span class="n">2</span><div><h3>${t('Documents', 'दस्तावेज़')}</h3><p>${t('A short agreement and a simple form.', 'एक छोटा एग्रीमेंट और एक सरल फ़ॉर्म।')}</p></div></div>
<div class="step"><span class="n">3</span><div><h3>${t('Setup', 'सेटअप')}</h3><p>${t('We set up your company step by step.', 'हम आपकी कंपनी का सेटअप कदम-दर-कदम करते हैं।')}</p></div></div>
<div class="step"><span class="n">4</span><div><h3>${t('90 days trial', '90 दिन का ट्रायल')}</h3><p>${t('Use it with real data. Continue only if you like it.', 'असली डेटा के साथ चलाएँ। पसंद आए तभी आगे बढ़ें।')}</p></div></div>
</div></div></section>${cta}`, '');

pages['features.html'] = page('features.html', 'Features', 'The ten modules of Mirror-HR: time office, payroll, performance, recruitment, workforce registers, training, CRM, decisions, stock and marketing.', `
<div class="page-h"><div class="wrap"><h1>${t('Features', 'फ़ीचर्स')}</h1><p>${t('Ten modules that work together. Take only the ones you need.', 'दस मॉड्यूल जो साथ मिलकर चलते हैं। केवल वही लें जो चाहिए।')}</p></div></div>
<section><div class="wrap"><div class="grid g3">${MODULES.map(m => `<div class="card"><i class="ti ${m[0]}"></i><h3>${t(m[1], m[2])}</h3><p>${t(m[3], m[4])}</p></div>`).join('')}</div></div></section>
<section class="alt"><div class="wrap"><h2>${t('Built for how Indian teams work', 'भारतीय टीमों के काम करने के तरीक़े के लिए')}</h2>
<div class="grid g3"><div class="card"><h3>${t('Hindi and English', 'हिंदी और अंग्रेज़ी')}</h3><p>${t('Every screen can be used in both languages.', 'हर स्क्रीन दोनों भाषाओं में चलती है।')}</p></div>
<div class="card"><h3>${t('Ready KPI library', 'तैयार KPI लाइब्रेरी')}</h3><p>${t('Hundreds of KPIs by function. We build a pack for your company.', 'फ़ंक्शन के हिसाब से सैकड़ों KPI। हम आपकी कंपनी का पैक बनाते हैं।')}</p></div>
<div class="card"><h3>${t('We set it up with you', 'सेटअप हम आपके साथ करते हैं')}</h3><p>${t('Step by step, with simple Excel formats for your data.', 'कदम-दर-कदम, आपके डेटा के लिए सरल Excel फ़ॉर्मेट के साथ।')}</p></div></div></div></section>${cta}`, 'features.html');

pages['pricing.html'] = page('pricing.html', 'Pricing', 'Mirror-HR pricing is based on the number of employees and the modules you choose.', `
<div class="page-h"><div class="wrap"><h1>${t('Pricing', 'प्राइसिंग')}</h1><p>${t('Priced by the number of employees and the modules you choose.', 'कर्मचारियों की संख्या और आपके चुने मॉड्यूल के हिसाब से।')}</p></div></div>
<section><div class="wrap"><div class="grid g2"><div class="est"><h3 style="margin:0 0 12px;color:var(--g1)">${t('Estimate your cost', 'अपनी लागत का अनुमान')}</h3>
<div class="two"><div><label for="emp">${t('Number of employees', 'कर्मचारियों की संख्या')}</label><input id="emp" type="number" min="1" value="50" inputmode="numeric"></div>
<div><label for="pack">${t('Module pack', 'मॉड्यूल पैक')}</label><select id="pack">${PACKS.map(p => `<option value="${p[0]}">${p[0]}</option>`).join('')}</select></div></div><div class="res" id="est"></div>
<p style="margin:12px 0 0"><a class="btn b-gold" href="contact.html">${t('Get a quotation', 'कोटेशन पाएँ')}</a></p></div>
<div><table><thead><tr><th>${t('Employees', 'कर्मचारी')}</th>${PACKS.map(p => `<th>${p[0]}</th>`).join('')}</tr></thead><tbody>${PRICING.slabs.map(s => `<tr><td>${slabLabel(s)}</td>${PACKS.map(p => `<td>${cell(s.rate[p[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p style="color:var(--mut);font-size:14px;margin:8px 0 0">${t('Price per employee per month. The final price is in your quotation.', 'प्रति कर्मचारी प्रति माह कीमत। अंतिम कीमत आपकी कोटेशन में होती है।')}</p></div></div></div></section>
<section class="alt"><div class="wrap"><h2>${t('Module packs', 'मॉड्यूल पैक')}</h2><p class="lead">${t('Choose a pack, or ask us for your own mix of modules.', 'एक पैक चुनें, या अपने मॉड्यूल का अलग मेल हमसे माँगें।')}</p>
<div class="grid g4">${PACKS.map(p => `<div class="card pack"><h3>${t(p[0], p[1])}</h3><ul>${p[2].map((x, i) => `<li>${t(x, p[3][i])}</li>`).join('')}</ul></div>`).join('')}</div></div></section>
<section><div class="wrap"><h2>${t('Good to know', 'जानने योग्य बातें')}</h2><div class="prose"><ul>
<li>${t('Every new company can start with a 90-day free trial. See how it works on the Free trial page.', 'हर नई कंपनी 90 दिन के फ्री ट्रायल से शुरू कर सकती है। यह कैसे चलता है, फ्री ट्रायल पेज पर देखें।')}</li>
<li>${t('A paid plan starts only after you accept a written quotation.', 'पेड प्लान आपके लिखित कोटेशन स्वीकार करने के बाद ही शुरू होता है।')}</li>
<li>${t('You can add modules later.', 'मॉड्यूल बाद में जोड़े जा सकते हैं।')}</li></ul></div></div></section>${cta}`, 'pricing.html');

pages['free-trial.html'] = page('free-trial.html', 'Free trial', 'A 90-day free trial of Mirror-HR with your own data. We set it up for you.', `
<div class="page-h"><div class="wrap"><h1>${t('90-day free trial', '90 दिन का फ्री ट्रायल')}</h1><p>${t('Try Mirror-HR with your own company data. We do the setup with you.', 'अपनी कंपनी के डेटा के साथ Mirror-HR आज़माएँ। सेटअप हम आपके साथ करते हैं।')}</p></div></div>
<section><div class="wrap"><div class="grid g2">
<div class="step"><span class="n">1</span><div><h3>${t('Demo and plan', 'डेमो और प्लान')}</h3><p>${t('We show you the product and agree the modules and the number of employees for the trial.', 'हम प्रोडक्ट दिखाते हैं और ट्रायल के मॉड्यूल और कर्मचारियों की संख्या तय करते हैं।')}</p></div></div>
<div class="step"><span class="n">2</span><div><h3>${t('Short documents', 'छोटे दस्तावेज़')}</h3><p>${t('You sign a short Trial Agreement and fill a simple Onboarding form. We also send a Requirement list so you know what we will need and when.', 'आप एक छोटा Trial Agreement साइन करते हैं और एक सरल Onboarding फ़ॉर्म भरते हैं। हम एक Requirement list भी भेजते हैं ताकि आपको पता रहे कि हमें क्या और कब चाहिए।')}</p></div></div>
<div class="step"><span class="n">3</span><div><h3>${t('Your login', 'आपका लॉगिन')}</h3><p>${t('We create your company login and send it to you.', 'हम आपकी कंपनी का लॉगिन बनाकर आपको भेजते हैं।')}</p></div></div>
<div class="step"><span class="n">4</span><div><h3>${t('Setup, step by step', 'सेटअप, कदम-दर-कदम')}</h3><p>${t('We set up your organisation, employees, shifts, leave and payroll one step at a time, asking you only for what each step needs.', 'हम आपका संगठन, कर्मचारी, शिफ़्ट, छुट्टी और पेरोल एक-एक कदम में सेटअप करते हैं, हर कदम पर केवल वही माँगते हैं जो चाहिए।')}</p></div></div>
<div class="step"><span class="n">5</span><div><h3>${t('Trial starts', 'ट्रायल शुरू')}</h3><p>${t('The 90 days start when the setup is complete, so no trial day is used while we set up.', '90 दिन तब शुरू होते हैं जब सेटअप पूरा हो जाए, इसलिए सेटअप के दौरान कोई ट्रायल दिन नहीं गिना जाता।')}</p></div></div>
<div class="step"><span class="n">6</span><div><h3>${t('Continue or stop', 'आगे बढ़ें या रुकें')}</h3><p>${t('To continue, you accept our quotation and pay the advance. If you do not continue, the account becomes read only after the trial and is closed 15 days later.', 'आगे बढ़ने के लिए आप हमारी कोटेशन स्वीकार करते हैं और एडवांस देते हैं। आगे न बढ़ें तो ट्रायल के बाद अकाउंट केवल पढ़ने योग्य हो जाता है और 15 दिन बाद बंद हो जाता है।')}</p></div></div>
</div></div></section>${cta}`, 'free-trial.html');
pages['free-trial.html'] = pages['free-trial.html'].replace('<div class="cta">', `<section><div class="wrap" style="text-align:center"><a class="btn b-green" href="contact.html?kind=trial">${t('Request a free trial', 'फ्री ट्रायल के लिए अनुरोध करें')}</a></div></section><div class="cta">`);

pages['contact.html'] = page('contact.html', 'Contact', 'Book a Mirror-HR demo or ask a question. Write to support_s@mirrorhr.pro or call 7898046666.', `
<div class="page-h"><div class="wrap"><h1>${t('Contact and demo', 'संपर्क और डेमो')}</h1><p>${t('Tell us about your company. We will call you to arrange a demo or your free trial.', 'अपनी कंपनी के बारे में बताएँ। हम डेमो या आपका फ्री ट्रायल तय करने के लिए आपको फ़ोन करेंगे।')}</p></div></div>
<section><div class="wrap"><div class="grid g2"><div class="card"><h3>${t('Demo, free trial or question', 'डेमो, फ्री ट्रायल या सवाल')}</h3>
<form class="form" id="cform" novalidate>
<div style="display:flex;flex-wrap:wrap;gap:6px 18px"><label style="font-weight:400"><input type="radio" name="kind" value="demo" checked> ${t('Book a demo', 'डेमो बुक करें')}</label><label style="font-weight:400"><input type="radio" name="kind" value="trial"> ${t('Free trial', 'फ्री ट्रायल')}</label><label style="font-weight:400"><input type="radio" name="kind" value="contact"> ${t('A question', 'एक सवाल')}</label></div>
<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div><div class="two"><div><label for="name">${t('Your name', 'आपका नाम')} *</label><input id="name" name="name" required></div><div><label for="company">${t('Company', 'कंपनी')} *</label><input id="company" name="company" required></div></div>
<div class="two"><div><label for="mobile">${t('Mobile', 'मोबाइल')} *</label><input id="mobile" name="mobile" required inputmode="tel" pattern="[0-9+ ]{10,14}"></div><div><label for="emp">${t('Number of employees', 'कर्मचारियों की संख्या')}</label><input id="emp" name="emp" type="number" min="1"></div></div>
<div><label for="email">Email *</label><input id="email" name="email" type="email" required></div>
<div><label for="pack">${t('Interested in', 'रुचि')}</label><select id="pack" name="pack">${PACKS.map(p => `<option>${p[0]}</option>`).join('')}<option>Not sure</option></select></div>
<div><label for="msg">${t('Message', 'संदेश')}</label><textarea id="msg" name="msg" rows="3"></textarea></div>
<div><button class="btn b-green" type="submit" id="send">${t('Send', 'भेजें')}</button> <button class="btn b-out" type="button" id="wa">${t('Or send on WhatsApp', 'या WhatsApp पर भेजें')}</button></div>
<p id="fmsg" class="fm" role="status"></p>
<p style="margin:0;color:var(--mut);font-size:13px">${t('We use your details only to contact you about Mirror-HR.', 'हम आपकी जानकारी केवल Mirror-HR के बारे में आपसे संपर्क करने के लिए इस्तेमाल करते हैं।')}</p></form></div>
<div class="card"><h3>${t('Talk to us', 'हमसे बात करें')}</h3><p><b>${t('Email', 'ईमेल')}:</b> <a href="mailto:${SITE.mail}">${SITE.mail}</a></p><p><b>${t('Phone', 'फ़ोन')}:</b> <a href="tel:+91${SITE.mobile}">${SITE.mobile}</a></p>
<p><b>${t('Address', 'पता')}:</b> ${SITE.owner}, ${SITE.place}</p><p style="margin-top:14px"><a class="btn b-out" href="${SITE.app}">${t('Existing client? Sign in', 'मौजूदा क्लाइंट? साइन इन करें')}</a></p></div></div></div></section>`, 'contact.html');

pages['privacy.html'] = page('privacy.html', 'Privacy', 'How Mirror-HR handles information.', `
<div class="page-h"><div class="wrap"><h1>${t('Privacy', 'गोपनीयता')}</h1></div></div><section><div class="wrap prose">
<p>${t('This page explains how ' + SITE.owner + ' handles information on this website and in Mirror-HR.', 'यह पेज बताता है कि ' + SITE.owner + ' इस वेबसाइट और Mirror-HR में जानकारी कैसे संभालता है।')}</p>
<h2>${t('This website', 'यह वेबसाइट')}</h2><p>${t('This website does not ask you to sign in. If you send the contact form, we receive and keep the details you type (name, company, mobile, email, number of employees and your message) so that we can contact you about a demo or a free trial. We use them only for that. We do not sell them. We do not use advertising trackers on this site.', 'इस वेबसाइट में साइन इन नहीं है। आप संपर्क फ़ॉर्म भेजते हैं तो आपकी लिखी जानकारी (नाम, कंपनी, मोबाइल, ईमेल, कर्मचारियों की संख्या और संदेश) हमें मिलती है और हम उसे रखते हैं, ताकि डेमो या फ्री ट्रायल के बारे में आपसे संपर्क कर सकें। हम उसे केवल इसी काम में लेते हैं और बेचते नहीं। इस साइट पर हम विज्ञापन ट्रैकर इस्तेमाल नहीं करते।')}</p>
<h2>${t('Mirror-HR and client data', 'Mirror-HR और क्लाइंट का डेटा')}</h2><p>${t('The data a company puts into Mirror-HR belongs to that company. We keep it safe and use it only to run the service for that company. The agreement with each client sets out data protection, and the return and export of data.', 'कोई कंपनी Mirror-HR में जो डेटा डालती है वह उसी कंपनी का है। हम उसे सुरक्षित रखते हैं और केवल उसी कंपनी की सेवा चलाने के लिए इस्तेमाल करते हैं। हर क्लाइंट के एग्रीमेंट में डेटा सुरक्षा और डेटा की वापसी व एक्सपोर्ट तय है।')}</p>
<h2>${t('Questions', 'सवाल')}</h2><p>${t('Write to', 'लिखें')} <a href="mailto:${SITE.mail}">${SITE.mail}</a>.</p></div></section>`, '');

pages['terms.html'] = page('terms.html', 'Terms', 'Terms of use of this website.', `
<div class="page-h"><div class="wrap"><h1>${t('Terms', 'शर्तें')}</h1></div></div><section><div class="wrap prose">
<p>${t('This website gives general information about Mirror-HR. Use of Mirror-HR by a company is governed by the written agreement signed with ' + SITE.owner + '.', 'यह वेबसाइट Mirror-HR की सामान्य जानकारी देती है। किसी कंपनी द्वारा Mirror-HR का उपयोग ' + SITE.owner + ' के साथ हुए लिखित एग्रीमेंट से तय होता है।')}</p>
<h2>${t('Prices and offers', 'कीमत और ऑफ़र')}</h2><p>${t('Prices shown here are for guidance. A paid plan starts only after you accept a written quotation.', 'यहाँ दिखाई गई कीमतें मार्गदर्शन के लिए हैं। पेड प्लान लिखित कोटेशन स्वीकार करने के बाद ही शुरू होता है।')}</p>
<h2>${t('Contact', 'संपर्क')}</h2><p><a href="mailto:${SITE.mail}">${SITE.mail}</a> · ${SITE.mobile}</p></div></section>`, '');

for (const [f, h] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), h);
fs.writeFileSync(path.join(OUT, 'style.css'), CSS.trim() + '\n');
fs.writeFileSync(path.join(OUT, 'site.js'), JS.trim() + '\n');
fs.writeFileSync(path.join(OUT, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#0B4A3B"/><path d="M11 24l6-7 4 4 8-9" fill="none" stroke="#F7D774" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE.base}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages).map(f => `<url><loc>${SITE.base}/${f === 'index.html' ? '' : f}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, '_headers'), `/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
console.log('website built:', Object.keys(pages).length, 'pages ->', OUT);
