/* New Clients (CRM & Sales): how a security service company wins a client.
   My Clients: every company the field officer has visited, newest visit first, and "Add new client": the enquiry details with the
   GPS location of the company, then a selfie at the site (stamped with date, time and location). My Follow-ups: the follow-ups by date
   (overdue, today, coming up, done, date moved); a follow-up visit needs only the location, a photo and what the client said.
   An interested company gets a quotation (versions kept), the final quotation an agreement, then a deployment date, and the client goes
   to Active Clients with the same field officer. The branch manager sees the day of each field officer.
   Also: the follow-up location is matched with the client's location (over 300 m is marked), photos only from the camera with a stamp,
   a follow-up is made by itself a month before the client's present agency contract ends, and a company already in someone's list is shown while typing. */
var SLEAD=[];
(function(){
const T0=()=>TODAY_S, ad=(d,n)=>addD(d,n);
const fd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?`${m[3]}/${m[2]}/${m[1].slice(2)}`:'—'};
const fm=s=>{const m=/^(\d{4})-(\d{2})/.exec(s||'');return m?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+m[1]:'—'};
const rs=n=>'₹'+Math.round(+n||0).toLocaleString('en-IN');
const t_=k=>{try{return t(k)}catch(e){return k}};
const empOf=id=>DATA.emps.find(e=>+e.id===+id);
const enm=id=>(empOf(id)||{}).name||'';
const brName=id=>{try{return nm('branches',id)}catch(e){return '-'}};
const meId=()=>{try{return +me()}catch(e){return 0}};
const isHR=()=>{try{return canBase()}catch(e){return state.role==='admin'||state.role==='hr'}};
/* who sees whose work: the field officer, his reporting and functional managers and theirs (all levels), HR and admin, and anyone given New Clients in an access profile (as far as its scope) */
const myTeam=()=>{const k=meId()+'|'+DATA.emps.length;if(myTeam.k!==k){myTeam.k=k;try{myTeam.v=teamIds(meId())}catch(e){myTeam.v=new Set()}}return myTeam.v};
const scopeIds=()=>{try{return apScopeIds('sales')}catch(e){return null}};
const seeFo=fo=>{if(isHR()||+fo===meId()||myTeam().has(+fo))return true;const sc=scopeIds();return !!(sc&&sc.has(+fo))};
const isMgr=()=>isHR()||SLEAD.some(l=>+l.fo!==meId()&&seeFo(l.fo))||(window.CLCLI||[]).some(c=>c.active!==false&&+c.fo&&+c.fo!==meId()&&seeFo(c.fo));
const mgrsOf=fo=>{const e=empOf(fo)||{};return [...new Set([e.mgr,e.fm].filter(Boolean).map(Number))]};
const canA=()=>{try{return can('sales','A')}catch(e){return true}};
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const hhmm=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const STG=[['fu','Follow-up','फ़ॉलो-अप'],['int','Interested','इंटरेस्टेड'],['quo','Quotation','कोटेशन'],['neg','Negotiation','नेगोशिएशन'],['won','Won','जीता']];
const stgName=k=>{const s=STG.find(x=>x[0]===k);return k==='lost'?L('Not interested','इंटरेस्टेड नहीं'):s?L(s[1],s[2]):k};
const TYP=[['factory','Factory / plant','फ़ैक्ट्री / प्लांट'],['office','Office','ऑफ़िस'],['warehouse','Warehouse','वेयरहाउस'],['society','Housing society','हाउसिंग सोसाइटी'],['hospital','Hospital','हॉस्पिटल'],['mall','Mall / shop','मॉल / दुकान'],['school','School / college','स्कूल / कॉलेज'],['bank','Bank / ATM','बैंक / ATM'],['site','Construction site','कंस्ट्रक्शन साइट'],['hotel','Hotel','होटल'],['other','Other','अन्य']];
const SRC=[['cold','Cold visit','बिना बुलाए विज़िट'],['ref','Reference','रेफ़रेंस'],['call','Phone call / enquiry','फ़ोन / इंक्वायरी'],['client','From our client','हमारे क्लाइंट से'],['online','Online','ऑनलाइन']];
const TEMP=[['hot','Hot','हॉट'],['warm','Warm','वॉर्म'],['cold','Cold','कोल्ड']];
const CUR=[['none','No security','सिक्योरिटी नहीं'],['agency','An agency','किसी एजेंसी के'],['inhouse','Their own guards','अपने गार्ड']];
const LOSTWHY=[['Rate is high','रेट ज़्यादा'],['Contract with another agency','दूसरी एजेंसी से कॉन्ट्रैक्ट'],['No need now','अभी ज़रूरत नहीं'],['Other','दूसरा']];
const MVWHY=[['Client not available','क्लाइंट मौजूद नहीं'],['Client asked for a later date','क्लाइंट ने बाद में बुलाया'],['Another visit took longer','दूसरी विज़िट में देर'],['Other','दूसरा']];
const nmOf=(list,k)=>{const x=list.find(y=>y[0]===k);return x?L(x[1],x[2]):''};
const seeLead=l=>seeFo(l.fo);
const canEdit=seeLead;
window.slCanWrite=(n,d)=>!!d&&canEdit(d);
const leadOf=id=>SLEAD.find(l=>+l.id===+id);
const lastQ=l=>(l.q||[])[(l.q||[]).length-1];
const open_=l=>l.stg!=='won'&&l.stg!=='lost';
const visits=l=>(l.log||[]).filter(x=>x.kind==='visit');
const lastVisit=l=>{const v=visits(l);return v.length?v[v.length-1].d:(l.at||'')};
const FAR=300;
const SL={tab:'mine',lid:null,mode:null,br:'',fo:'',q:'',cf:'all',ff:'now',gps:null,gpsErr:'',photo:'',draft:null}
try{window.viewReset(SL)}catch(e){};window.slState=SL;
/* the stage a person reads */
const stView=l=>l.sent?[L('Active Client ✓','एक्टिव क्लाइंट ✓'),'p-ok']:l.stg==='won'?[L('Final','फ़ाइनल'),'p-ok']:l.stg==='lost'?[stgName('lost'),'sl-m']:l.stg==='int'?[stgName('int'),'p-ok']:l.stg==='fu'?[stgName('fu'),'sl-b']:[L('Quotation','कोटेशन')+(l.stg==='neg'?' V'+(l.q||[]).length:''),'p-teal'];
/* ---------- location ---------- */
const dist=(a,b)=>{if(!a||!b)return null;const R=6371000, r=x=>x*Math.PI/180, dl=r(b.lat-a.lat), dg=r(b.lng-a.lng), h=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dg/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))};
const mDist=m=>m==null?'':m<1000?m+' m':(m/1000).toFixed(1)+' km';
const mapA=g=>g?`<a href="https://maps.google.com/?q=${+g.lat},${+g.lng}" target="_blank" rel="noopener">${L('map','मैप')}</a>`:'';
function gpsBox(){const l=SL.mode==='fuv'?leadOf(SL.lid):null, g=SL.gps, dm=l&&g?dist(l.loc,g):null, far=dm!=null&&dm>FAR;
  const pin=c=>`<svg width="28" height="28" viewBox="0 0 24 24" style="flex:none"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z" fill="${c}"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>`;
  const body=!g?(SL.gpsErr?`<b>${L('Location not taken','लोकेशन नहीं मिली')}</b><small>${esc(SL.gpsErr)}</small>`:`<b>${L('Taking the location…','लोकेशन ली जा रही है…')}</b><small>${L('Stand at the company and allow location on the phone','कंपनी पर खड़े होकर फ़ोन में लोकेशन की अनुमति दें')}</small>`)
    :l?(l.loc?`<b>${far?'⚠ ':''}${mDist(dm)} ${L('from the client','क्लाइंट की जगह से')}${far?'':' ✓'}</b><small>${far?L('Far from the place saved at the first visit. The branch manager will see this.','पहली विज़िट वाली जगह से दूर। ब्रांच मैनेजर को दिखेगा।'):L('Matches the place of the first visit','पहली विज़िट की जगह से मिलती है')} · ±${g.acc} m · ${mapA(g)}</small>`:`<b>${L('Location taken','लोकेशन ली गई')} ✓</b><small>${L('This becomes the client location','यही क्लाइंट की लोकेशन बनेगी')} · ±${g.acc} m · ${mapA(g)}</small>`)
    :`<b>${L('Location recorded','लोकेशन रिकॉर्ड हो गई')} ✓</b><small>${g.lat}, ${g.lng} · ±${g.acc} m · ${mapA(g)}</small>`;
  return `<div id="slGpsBox" class="slgps ${g?(far?'bad':'ok'):SL.gpsErr?'bad':''}">${pin(g?(far?'var(--bad)':'var(--ok)'):'var(--teal)')}<div style="flex:1;min-width:0">${body}</div><button type="button" class="btn btn-o btn-s" data-slgps>${g?L('Take again','दोबारा लें'):L('Record location','लोकेशन लें')}</button></div>`}
function paintGps(){const b=document.getElementById('slGpsBox');if(b)b.outerHTML=gpsBox()}
function takeGps(){SL.gps=null;SL.gpsErr='';paintGps();
  try{if(!navigator.geolocation)throw new Error('no');navigator.geolocation.getCurrentPosition(p=>{SL.gps={lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy)};paintGps()},
    e=>{SL.gpsErr=e&&e.code===1?L('Location is not allowed. Allow it in the phone settings for this app.','लोकेशन की अनुमति नहीं है। फ़ोन की सेटिंग में इस ऐप के लिए चालू करें।'):L('Could not get the location. Go in the open and try again.','लोकेशन नहीं मिली। खुले में जाकर दोबारा लें।');paintGps()},{enableHighAccuracy:true,timeout:20000,maximumAge:0})}
  catch(e){SL.gpsErr=L('This phone cannot give the location','यह फ़ोन लोकेशन नहीं दे सकता');paintGps()}}
/* ---------- the photo: only from the camera, stamped with date, time, location and name ---------- */
function stampPhoto(file,co){return new Promise((ok,no)=>{if(!/^image\//.test(file.type))return no(new Error(L('Choose a photo','फ़ोटो चुनें')));
  if(file.lastModified&&Date.now()-file.lastModified>15*60000)return no(new Error(L('This photo is old. Take it now with the camera.','यह फ़ोटो पुरानी है। अभी कैमरे से लें।')));
  const fr=new FileReader();fr.onerror=()=>no(new Error('read'));fr.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('image'));im.onload=()=>{
    const k=Math.min(1,1000/Math.max(im.width,im.height)), c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
    const g=SL.gps, e=empOf(meId())||{}, fs=Math.max(13,Math.round(c.width/34)), lines=[g?`${g.lat}, ${g.lng}  ±${g.acc} m`:L('Location not taken','लोकेशन नहीं मिली'),`${fd(T0())} ${hhmm()}`,`${co||''}`.slice(0,48),`${e.name||''}${e.code?' ('+e.code+')':''}`].filter(Boolean), h=Math.round(lines.length*fs*1.35+fs);
    x.fillStyle='rgba(0,0,0,.58)';x.fillRect(0,c.height-h,c.width,h);x.fillStyle='#fff';x.font=`600 ${fs}px system-ui,sans-serif`;lines.forEach((s,i)=>x.fillText(s,Math.round(fs*.6),c.height-h+Math.round(fs*(1.25+i*1.35))));
    ok(c.toDataURL('image/jpeg',0.72))};im.src=fr.result};fr.readAsDataURL(file)})}
const camHTML=()=>`<div class="slcam">${SL.photo?`<img id="slPrev" src="${esc(SL.photo)}" alt="">`:`<div id="slPrev" class="slnoph">📷<br><small>${L('No photo yet','अभी फ़ोटो नहीं')}</small></div>`}</div>
  <div class="tools" style="margin-top:8px"><label class="btn btn-p" style="margin:0;cursor:pointer">🤳 ${L('Take a selfie','सेल्फ़ी लें')}<input type="file" accept="image/*" capture="user" data-slph hidden></label><label class="btn btn-o" style="margin:0;cursor:pointer">🏢 ${L('Photo of the building','बिल्डिंग की फ़ोटो')}<input type="file" accept="image/*" capture="environment" data-slph hidden></label></div>
  <small class="slnote">${L('Keep the company board or gate behind you. The date, time and location are printed on the photo. Only a photo taken now works, not an old one from the gallery.','पीछे कंपनी का बोर्ड या गेट दिखे। फ़ोटो पर तारीख़, समय और लोकेशन छप जाती है। सिर्फ़ अभी खींची फ़ोटो चलेगी, गैलरी की पुरानी नहीं।')}</small>`;
/* ---------- the enquiry details (used to add a client and to change its details) ---------- */
const fld=(n,lab,v,o={})=>`<div${o.w?' class="slw"':''}><label>${lab}${o.req?' *':''}</label>${o.sel?`<select class="inp" name="${n}">${o.sel.map(x=>`<option value="${x[0]}" ${String(v==null?'':v)===x[0]?'selected':''}>${esc(L(x[1],x[2]))}</option>`).join('')}</select>`:o.ta?`<textarea class="inp" name="${n}" rows="2" maxlength="1000">${esc(v||'')}</textarea>`:`<input class="inp" name="${n}" type="${o.t||'text'}"${o.t==='number'?' min="0"':''}${o.im?` inputmode="${o.im}"`:''} maxlength="${o.max||150}" value="${esc(v==null?'':String(v))}"${o.ph?` placeholder="${esc(o.ph)}"`:''}>`}</div>`;
const sec=(h,body,sub)=>`<div class="card slsec"><h3>${h}${sub?` <small>${sub}</small>`:''}</h3><div class="slf">${body}</div></div>`;
function detailHTML(v){v=v||{};return sec(L('Company','कंपनी'),
    fld('co',L('Company name','कंपनी का नाम'),v.co,{req:1,w:1})+fld('typ',L('Type of place','जगह का प्रकार'),v.typ||'factory',{sel:TYP})+fld('area',L('Area / city','एरिया / शहर'),v.area)
    +fld('addr',L('Full office address','ऑफ़िस का पूरा पता'),v.addr,{req:1,w:1,max:250})+fld('pin',L('Pincode','पिनकोड'),v.pin,{im:'numeric',max:6})+fld('gst',L('GSTIN (for the quotation)','GSTIN (कोटेशन के लिए)'),v.gst,{max:15}))
  +sec(L('Who you met','किससे मिले'),
    fld('rep',L('Name','नाम'),v.rep,{req:1})+fld('desig',L('Designation','पद'),v.desig)+fld('mob',L('Mobile','मोबाइल'),v.mob,{req:1,im:'tel',max:15})+fld('email',L('Email','ईमेल'),v.email,{t:'email',max:120})
    +fld('dm',L('Decision maker (if someone else)','फ़ैसला कौन लेगा (अगर कोई और)'),v.dm)+fld('dmDes',L('Their designation','उनका पद'),v.dmDes)+fld('dmMob',L('Their mobile','उनका मोबाइल'),v.dmMob,{im:'tel',max:15})+fld('hrNo',L('HR / accounts number','HR / अकाउंट्स नंबर'),v.hrNo,{im:'tel',max:20}))
  +sec(L('Security there now','अभी की सिक्योरिटी'),
    fld('cur',L('Security now','अभी सिक्योरिटी'),v.cur||'none',{sel:CUR})+fld('agency',L('Agency name','एजेंसी का नाम'),v.agency)+fld('curN',L('Guards now','अभी गार्ड'),v.curN||'',{t:'number'})+fld('curRate',L('They pay per guard (₹)','वो प्रति गार्ड देते हैं (₹)'),v.curRate||'',{t:'number'})
    +fld('cEnd',L('Agency contract ends','एजेंसी का कॉन्ट्रैक्ट ख़त्म'),v.cEnd,{t:'month'})+fld('issue',L('What is the problem now','अभी क्या दिक़्क़त है'),v.issue,{w:1,max:250}),
    L('A follow-up is made by itself a month before the contract ends','कॉन्ट्रैक्ट ख़त्म होने से एक महीना पहले फ़ॉलो-अप अपने आप बनेगा'))
  +sec(L('What they need','उन्हें क्या चाहिए'),
    fld('m',L('Male guards','मेल गार्ड'),v.m||0,{t:'number'})+fld('f',L('Female guards','फ़ीमेल गार्ड'),v.f||0,{t:'number'})+fld('sup',L('Supervisor','सुपरवाइज़र'),v.sup||0,{t:'number'})+fld('gun',L('Gunman','गनमैन'),v.gun||0,{t:'number'})
    +fld('sh',L('Shift','शिफ़्ट'),String(v.sh||8),{sel:[['8','8 hours','8 घंटे'],['12','12 hours','12 घंटे']]})+fld('day',L('Day shift guards','दिन की शिफ़्ट के गार्ड'),v.day==null?'':v.day,{t:'number'})+fld('night',L('Night shift guards','रात की शिफ़्ट के गार्ड'),v.night==null?'':v.night,{t:'number'})+fld('from',L('Needed from','कब से चाहिए'),v.from,{t:'month'})
    +`<div class="slw" id="slDN">${dnLine(v)}</div>`)}
/* day + night must come to the guards asked for, so operations know the shifts before the client signs */
const dnErr=v=>{const g=(+v.m||0)+(+v.f||0), d=+v.day||0, n=+v.night||0;return g&&d+n!==g?L(`Day ${d} + Night ${n} = ${d+n}, but the guards are ${g} (${+v.m||0} male + ${+v.f||0} female). Correct the count.`,`दिन ${d} + रात ${n} = ${d+n}, पर गार्ड ${g} हैं (${+v.m||0} मेल + ${+v.f||0} फ़ीमेल)। गिनती ठीक करें।`):''};
function dnLine(v){const g=(+v.m||0)+(+v.f||0);if(!g)return '';if(String(v.day==null?'':v.day)===''&&String(v.night==null?'':v.night)==='')return `<small style="color:var(--muted)">${L('Write how many of the '+g+' guards are in the day and how many at night','लिखें '+g+' गार्ड में से कितने दिन में और कितने रात में')}</small>`;
  const e=dnErr(v);return `<div style="border-radius:8px;padding:8px 11px;font-size:13px;${e?'background:#fde8e8;color:#b42318':'background:#e5f6ee;color:#11734b'}">${e?esc(e):'✓ '+L(`Day ${+v.day||0} + Night ${+v.night||0} = ${g} guards (${+v.m||0} male, ${+v.f||0} female)`,`दिन ${+v.day||0} + रात ${+v.night||0} = ${g} गार्ड (${+v.m||0} मेल, ${+v.f||0} फ़ीमेल)`)}</div>`}
const nxChips=sel=>`<div class="slchips">${[[3,'+3'],[7,'+7'],[10,'+10'],[15,'+15'],[30,'+30']].map(([n,s])=>`<button type="button" class="slchip ${sel===n?'on':''}" data-slnx="${n}">${s} ${L('days','दिन')}</button>`).join('')}</div>`;
function resultHTML(v){v=v||{};return sec(L('Result of the visit','विज़िट का नतीजा'),
  fld('st',L('Result','नतीजा'),v.st||'fu',{sel:[['fu','Follow-up','फ़ॉलो-अप'],['int','Interested','इंटरेस्टेड'],['lost','Not interested','इंटरेस्टेड नहीं']]})+fld('temp',L('Lead','लीड'),v.temp||'warm',{sel:TEMP})+fld('src',L('How it came','कैसे मिली'),v.src||'cold',{sel:SRC})
  +fld('rm',L('What was said','क्या बात हुई'),v.rm,{req:1,w:1,ta:1})
  +`<div class="slw"><label>${L('Next follow-up','अगला फ़ॉलो-अप')} *</label><div class="tools" style="margin:0;align-items:center"><input class="inp" type="date" name="nx" id="slNx" value="${esc(v.nx||ad(T0(),7))}" min="${T0()}" style="width:auto">${nxChips(v.nx?0:7)}</div></div>`)}
function readDetail(v,l){const s=x=>(x||'').trim(), n=x=>Math.max(0,+x||0);
  Object.assign(l,{co:s(v.co),typ:v.typ||'',area:s(v.area),addr:s(v.addr),pin:s(v.pin),gst:s(v.gst).toUpperCase(),rep:s(v.rep),desig:s(v.desig),mob:s(v.mob),email:s(v.email),dm:s(v.dm),dmDes:s(v.dmDes),dmMob:s(v.dmMob),hrNo:s(v.hrNo),
    cur:v.cur||'none',agency:s(v.agency),curN:n(v.curN),curRate:n(v.curRate),cEnd:v.cEnd||'',issue:s(v.issue),m:n(v.m),f:n(v.f),sup:n(v.sup),gun:n(v.gun),sh:+v.sh||8,day:n(v.day),night:n(v.night),from:v.from||''});
  if(l.cEnd!==l._cEnd){l.cRemDone=false;l._cEnd=l.cEnd}return l}
const needErr=v=>!(v.co||'').trim()?L('Write the company name','कंपनी का नाम लिखें'):!(v.addr||'').trim()?L('Write the office address','ऑफ़िस का पता लिखें'):!(v.rep||'').trim()?L('Write whom you met','किससे मिले, लिखें'):(v.mob||'').replace(/\D/g,'').length<10?L('Write a 10 digit mobile','10 अंक का मोबाइल लिखें'):(v.gst||'').trim()&&!/^[0-9]{2}[A-Z0-9]{13}$/i.test((v.gst||'').trim())?L('The GSTIN has 15 letters and digits','GSTIN में 15 अक्षर और अंक होते हैं'):dnErr(v);
/* a company or mobile already in someone's list */
const norm=s=>(s||'').toLowerCase().replace(/\b(pvt|private|ltd|limited|llp|the|and|co)\b/g,'').replace(/[^a-z0-9]/g,'');
function dupHint(co,mob,gst,skip){const c=norm(co), m=(mob||'').replace(/\D/g,'').slice(-10), g=(gst||'').trim().toUpperCase();if(c.length<4&&m.length<10&&g.length<15)return '';
  const hit=SLEAD.find(l=>+l.id!==+skip&&((c.length>=4&&norm(l.co)&&(norm(l.co).includes(c)||c.includes(norm(l.co))))||(m.length>=10&&(l.mob||'').replace(/\D/g,'').slice(-10)===m)||(g.length===15&&l.gst===g)));if(!hit)return '';
  const mine=+hit.fo===meId(), sv=stView(hit);
  return `<div class="sldup">${mine?L('Already in your list: ','आपकी लिस्ट में पहले से है: '):L('Already in the list of ','पहले से इनकी लिस्ट में है: ')+`<b>${esc(enm(hit.fo))}</b>: `}<b>${esc(hit.co)}</b> <span class="pill ${sv[1]}">${esc(sv[0])}</span>${seeLead(hit)?` <button type="button" class="btn btn-o btn-s" data-slopen="${hit.id}">${L('Open','खोलें')}</button>`:''}${mine?'':`<br><small>${L('Talk to your branch manager first, so two people do not go to one client.','पहले ब्रांच मैनेजर से बात करें, ताकि एक क्लाइंट पर दो लोग न जाएँ।')}</small>`}</div>`}
/* ---------- add a new client: step 1 details, step 2 photo ---------- */
function newHTML(){const v=SL.draft||{};
  return `<button class="btn btn-o btn-s" data-slcancel style="margin-bottom:10px">← ${L('Back','वापस')}</button>
  <div class="page-h"><div><h1>${L('Add new client','नया क्लाइंट जोड़ें')}</h1><p>${L('Step 1 of 2: details of the company. Fill it at the company.','स्टेप 1/2: कंपनी की डिटेल। कंपनी में ही भरें।')}</p></div></div>
  <div class="slprog"><span class="on"></span><span></span></div>
  <form id="slNew" class="slnarrow">${gpsBox()}<div id="slDup">${dupHint(v.co,v.mob,v.gst)}</div>${detailHTML(v)}${resultHTML(v)}
   <div id="slE" class="slerr"></div><div class="acts"><button type="button" class="btn btn-o" data-slcancel>${t_('cancel')}</button><button class="btn btn-p">${L('Next: photo at the site →','आगे: साइट पर फ़ोटो →')}</button></div></form>`}
function photoHTML(){const v=SL.draft||{};
  return `<button class="btn btn-o btn-s" data-slstep1 style="margin-bottom:10px">← ${L('Back to the details','डिटेल पर वापस')}</button>
  <div class="page-h"><div><h1>${L('Photo at the site','साइट पर फ़ोटो')}</h1><p>${L('Step 2 of 2','स्टेप 2/2')} · ${esc(v.co||'')}</p></div></div>
  <div class="slprog"><span class="on"></span><span class="on"></span></div>
  <div class="card slnarrow">${camHTML()}<div id="slE" class="slerr"></div><button class="btn btn-p slbig" data-slsave ${SL.photo?'':'disabled'}>${L('Save visit','विज़िट सेव करें')}</button>
   <small class="slnote">${L('Without a photo the visit is not saved. After saving, the client is in My Clients and the follow-up in My Follow-ups on','फ़ोटो के बिना विज़िट सेव नहीं होगी। सेव होते ही क्लाइंट My Clients में और फ़ॉलो-अप My Follow-ups में')} ${v.st==='lost'?'—':fd(v.nx)}.</small></div>`}
function goStep2(f){const v=Object.fromEntries(new FormData(f)), er=m=>{f.querySelector('#slE').textContent=m;f.querySelector('#slE').scrollIntoView({block:'center'})};
  const e=needErr(v);if(e)return er(e);if(!(v.rm||'').trim())return er(L('Write what was said','क्या बात हुई, लिखें'));
  if(v.st!=='lost'&&(!v.nx||v.nx<T0()))return er(L('Choose the next follow-up from today','अगला फ़ॉलो-अप आज या बाद की तारीख़ चुनें'));
  if(!SL.gps&&!isHR())return er(L('Record the location of the company first','पहले कंपनी की लोकेशन लें'));
  SL.draft=v;SL.mode='new2';render();scrollTo(0,0)}
function saveNew(){const v=SL.draft;if(!v)return;if(!SL.photo)return toast(L('Take the photo first','पहले फ़ोटो लें'));
  const e=empOf(meId())||{}, st=v.st==='lost'?'lost':v.st==='int'?'int':'fu';
  const l=readDetail(v,{id:++seq,br:e.branch||'',fo:meId(),stg:st,req:null,q:[],ag:'',sent:0,at:T0(),by:meId(),temp:v.temp||'',src:v.src||'',loc:SL.gps||null,moves:0,st0:st});
  l.next=st==='lost'?'':v.nx;l.lostWhy=st==='lost'?(v.rm||'').trim():'';
  l.log=[{d:T0(),tm:hhmm(),t:(v.rm||'').trim(),by:meId(),kind:'visit',due:'',gps:SL.gps||null,photo:SL.photo,first:1}];
  if(st==='int')l.req={tot:(l.m+l.f)||1,m:l.m,f:l.f,day:+l.day||0,night:+l.night||0,sh:l.sh};
  SLEAD.push(l);audit('New Clients','Visit',l.co,stgName(st));SL.photo='';SL.draft=null;SL.mode=null;SL.tab='mine';SL.gps=null;
  toast(st==='lost'?L('Visit saved','विज़िट सेव'):L('Visit saved. Next follow-up ','विज़िट सेव। अगला फ़ॉलो-अप ')+fd(l.next));render();scrollTo(0,0)}
/* ---------- a follow-up visit: location, photo, what the client said ---------- */
function fuvHTML(l){const fv=SL.fv||{}, n=visits(l).length+1, last=(l.log||[]).filter(x=>x.t).slice(-1)[0];
  return `<button class="btn btn-o btn-s" data-slcancel style="margin-bottom:10px">← ${L('Back','वापस')}</button>
  <div class="page-h"><div><h1>${L('Follow-up visit','फ़ॉलो-अप विज़िट')}</h1><p>${esc(l.co)} · ${L('visit','विज़िट')} ${n}${l.next?' · '+L('due','तय')+' '+fd(l.next):''}</p></div></div>
  <div class="slnarrow">${last?`<div class="card" style="font-size:13px"><small style="color:var(--muted)">${L('Last time','पिछली बार')} · ${fd(last.d)}</small><br>${esc(last.t)}</div>`:''}
   ${gpsBox()}
   <div class="card slsec"><h3>${L('Photo','फ़ोटो')} <small>${L('needed','ज़रूरी')}</small></h3>${camHTML()}</div>
   <div class="card slsec"><h3>${L('What the client said','क्लाइंट ने क्या कहा')} <small>${L('needed','ज़रूरी')}</small></h3><textarea class="inp" id="slRm" rows="3" maxlength="1000">${esc(fv.rm||'')}</textarea></div>
   <div class="card slsec"><h3>${L('What next','आगे क्या')}</h3>
    <div class="slout">${[['fu','🔁 '+L('Follow-up goes on','फ़ॉलो-अप जारी')],['int','👍 '+L('Interested: go to quotation','इंटरेस्टेड: कोटेशन पर जाएँ')],['lost','✕ '+L('Not interested','इंटरेस्टेड नहीं')]].map(([k,s],i)=>`<label><input type="radio" name="slOut" value="${k}" ${(fv.out||'fu')===k?'checked':''}> ${s}</label>`).join('')}</div>
    <div id="slNxW" style="margin-top:8px" ${fv.out==='lost'?'hidden':''}><label>${L('Next follow-up','अगला फ़ॉलो-अप')}</label><div class="tools" style="margin:0;align-items:center"><input class="inp" type="date" id="slNx" value="${esc(fv.nx||ad(T0(),7))}" min="${T0()}" style="width:auto">${nxChips(fv.nx?0:7)}</div></div>
    <div id="slWhyW" ${fv.out==='lost'?'':'hidden'} style="margin-top:8px"><label>${L('Reason','कारण')}</label><select class="inp" id="slWhy">${LOSTWHY.map(x=>`<option ${fv.why===L(x[0],x[1])?'selected':''}>${esc(L(x[0],x[1]))}</option>`).join('')}</select></div></div>
   <div id="slE" class="slerr"></div><button class="btn btn-p slbig" data-slfusave ${SL.photo?'':'disabled'}>${L('Save follow-up','फ़ॉलो-अप सेव करें')}</button></div>`}
function fuSave(l){const rm=((document.getElementById('slRm')||{}).value||'').trim(), out=(document.querySelector('[name=slOut]:checked')||{}).value||'fu', nx=(document.getElementById('slNx')||{}).value||'', er=m=>{const e=document.getElementById('slE');if(e){e.textContent=m;e.scrollIntoView({block:'center'})}};
  if(!SL.gps&&!isHR())return er(L('Record the location first','पहले लोकेशन लें'));if(!SL.photo)return er(L('Take the photo first','पहले फ़ोटो लें'));if(!rm)return er(L('Write what the client said','क्लाइंट ने क्या कहा, लिखें'));
  if(out!=='lost'&&(!nx||nx<T0()))return er(L('Choose the next date from today','अगली तारीख़ आज या बाद की चुनें'));
  const dm=dist(l.loc,SL.gps), far=dm!=null&&dm>FAR;if(!l.loc&&SL.gps)l.loc=SL.gps;
  (l.log=l.log||[]).push({d:T0(),tm:hhmm(),t:rm,by:meId(),kind:'visit',due:l.next||'',gps:SL.gps||null,photo:SL.photo,dist:dm,far:far?1:0,to:out==='fu'?undefined:out});l.moves=0;
  if(out==='lost'){l.stg='lost';l.lostWhy=[(document.getElementById('slWhy')||{}).value,rm].filter(Boolean).join(' · ');l.next=''}
  else{l.next=nx;if(out==='int'&&l.stg==='fu'){l.stg='int';l.req=l.req||{tot:(l.m+l.f)||1,m:l.m,f:l.f,day:+l.day||0,night:+l.night||0,sh:l.sh}}}
  if(far){const e=empOf(l.fo)||{};(window.notifyAs||notify)([+e.mgr],`${L('Follow-up visit far from the client','क्लाइंट की जगह से दूर फ़ॉलो-अप विज़िट')}: ${l.co} · ${enm(l.fo)} · ${mDist(dm)}`,{page:'sales'},'SLFAR|'+l.id+'|'+(l.log.length))}
  audit('New Clients','Follow-up visit',l.co,out+(far?' far '+dm+'m':''));SL.photo='';SL.gps=null;SL.mode=null;
  if(out==='int'){toast(L('Saved. Now make the quotation','सेव। अब कोटेशन बनाएँ'))}else{SL.lid=null;SL.tab='fu';toast(out==='lost'?L('Saved as not interested','इंटरेस्टेड नहीं सेव'):L('Saved. Next follow-up ','सेव। अगला फ़ॉलो-अप ')+fd(nx))}
  render();scrollTo(0,0)}
function moveModal(l){openModal(`<h3 style="margin-top:0">${L('Could not go?','जा नहीं पाए?')} · ${esc(l.co)}</h3><small style="color:var(--muted)">${L('Due','तय')} ${fd(l.next)}${l.moves?` · ${L('date moved','तारीख़ बढ़ी')} ${l.moves}×`:''}</small>
  <label>${L('Why','क्यों')} *</label><select class="inp" name="why">${MVWHY.map(x=>`<option>${esc(L(x[0],x[1]))}</option>`).join('')}</select><label>${L('Note','नोट')}</label><textarea class="inp" name="note" rows="2" maxlength="300"></textarea>
  <label>${L('New date','नई तारीख़')} *</label><div class="tools" style="margin:0;align-items:center"><input class="inp" type="date" name="nx" value="${ad(T0(),3)}" min="${T0()}" style="width:auto">${nxChips(3)}</div>
  <small style="color:var(--muted);display:block;margin-top:8px">${L('This counts as date moved, not as a visit. A follow-up moved more than 2 times goes to the branch manager.','यह "तारीख़ बढ़ाई" में गिना जाता है, विज़िट में नहीं। 2 बार से ज़्यादा बढ़ाने पर ब्रांच मैनेजर को जाता है।')}</small>
  <div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${L('Move the date','तारीख़ बढ़ाएँ')}</button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f));if(!v.nx||v.nx<T0())return toast(L('Choose a date from today','आज या बाद की तारीख़ चुनें'));
   const why=[v.why,(v.note||'').trim()].filter(Boolean).join(' · ');(l.log=l.log||[]).push({d:T0(),tm:hhmm(),t:why,by:meId(),kind:'move',due:l.next||'',to:v.nx});l.moves=(+l.moves||0)+1;l.next=v.nx;
   if(l.moves>2){const e=empOf(l.fo)||{};(window.notifyAs||notify)([+e.mgr,hrId()],`${L('Follow-up date moved','फ़ॉलो-अप की तारीख़ बढ़ी')} ${l.moves}×: ${l.co} · ${enm(l.fo)}`,{page:'sales'},'SLMV|'+l.id+'|'+l.moves)}
   audit('New Clients','Date moved',l.co,v.nx);close();toast(L('Date moved to ','तारीख़ बढ़ी: ')+fd(v.nx));render()})}
/* ---------- assign follow-up / change field officer: Admin, HR and a manager over the field officers (Branch Manager) ---------- */
const canAsg=()=>{try{return isHR()||(isMgr()&&can('sales','E'))}catch(e){return isHR()}};
const asgOk=l=>!l.sent&&seeLead(l);
/* field officers a person may give work to: everyone for Admin/HR, the people in their scope for a manager; the ones with clients first */
function asgFos(){const has=new Set(SLEAD.map(l=>+l.fo));return DATA.emps.filter(e=>e.active!==false&&(!e.lwd||e.lwd>=T0())&&seeFo(+e.id)).sort((a,b)=>(has.has(+b.id)-has.has(+a.id))||String(a.name).localeCompare(String(b.name))).map(e=>({id:+e.id,name:e.name,br:e.branch,fo:has.has(+e.id)}))}
const ASGWHY=[['Officer left / moved','ऑफ़िसर गया / बदला'],['Workload','काम का बोझ'],['Area change','एरिया बदला'],['Other','अन्य']];
/* "Assigned to you" stays until the new field officer makes a visit */
const asgFresh=l=>{const a=l.asg;return !!a&&+a.to===+l.fo&&!visits(l).some(x=>x.d>=a.d&&+(x.by||0)===+l.fo)};
function asgModal(ids){const ls=ids.map(leadOf).filter(l=>l&&asgOk(l));if(!ls.length)return toast(L('Choose a client','क्लाइंट चुनें'));
  const fos=asgFos(), one=ls.length===1?ls[0]:null, lost=ls.filter(l=>l.stg==='lost').length;
  const opt=f=>`<option value="${f.id}">${esc(f.name)}${f.br?' · '+esc(brName(f.br)):''}</option>`;
  openModal(`<h3 style="margin-top:0">${one?L('Change field officer','फ़ील्ड ऑफ़िसर बदलें')+' · '+esc(one.co):L('Assign follow-up','फ़ॉलो-अप असाइन करें')+' · '+ls.length+' '+L('clients','क्लाइंट')}</h3>
   <small style="color:var(--muted);display:block">${esc(ls.slice(0,6).map(l=>l.co+' ('+enm(l.fo)+')').join(', '))}${ls.length>6?' …':''}${lost?' · '+L(lost+' not interested: they come back as Follow-up',lost+' इंटरेस्टेड नहीं: ये फिर से फ़ॉलो-अप बनेंगे'):''}</small>
   <label>${L('New field officer','नया फ़ील्ड ऑफ़िसर')} *</label><select class="inp" name="fo"><option value="">${L('Choose','चुनें')}</option>${fos.some(f=>f.fo)?`<optgroup label="${L('Field officers','फ़ील्ड ऑफ़िसर')}">${fos.filter(f=>f.fo).map(opt).join('')}</optgroup>`:''}<optgroup label="${L('Other staff','बाकी स्टाफ़')}">${fos.filter(f=>!f.fo).map(opt).join('')}</optgroup></select>
   ${isHR()?'':`<small style="color:var(--muted)">${L('Only the people you look after','सिर्फ़ वो लोग जिन्हें आप देखते हैं')}</small>`}
   <label>${L('Follow-up visit date','फ़ॉलो-अप विज़िट की तारीख़')} *</label><div class="slchips">${[[0,L('Today','आज')],[1,L('Tomorrow','कल')],[2,'+2 '+L('days','दिन')],[7,'+7 '+L('days','दिन')],['keep',L("Keep each client's date",'हर क्लाइंट की अपनी तारीख़')]].map(([k,s])=>`<button type="button" class="slchip ${k===2?'on':''}" data-asgd="${k}">${s}</button>`).join('')}</div>
   <input class="inp" type="date" name="d" value="${ad(T0(),2)}" min="${T0()}" style="width:auto;margin-top:6px"><input type="hidden" name="keep" value="">
   <label>${L('Note for the field officer','फ़ील्ड ऑफ़िसर के लिए नोट')}</label><textarea class="inp" name="note" rows="2" maxlength="300"></textarea>
   <label>${L('Reason for the change','बदलाव का कारण')}</label><div class="slchips">${ASGWHY.map((x,i)=>`<label class="slchip" style="cursor:pointer"><input type="radio" name="why" value="${esc(x[0])}" ${i===0?'checked':''} style="margin:0 4px 0 0">${esc(L(x[0],x[1]))}</label>`).join('')}</div>
   <div id="asgE" style="color:var(--bad);font-size:12px;margin-top:6px"></div>
   <div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${one?L('Change field officer','फ़ील्ड ऑफ़िसर बदलें'):L('Assign','असाइन करें')+' '+ls.length+' '+L('clients','क्लाइंट')}</button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f)), er=m=>{f.querySelector('#asgE').textContent=m}, to=+v.fo, keep=v.keep==='1';
    if(!to)return er(L('Choose the new field officer','नया फ़ील्ड ऑफ़िसर चुनें'));if(!keep&&(!v.d||v.d<T0()))return er(L('Choose a date from today','आज या बाद की तारीख़ चुनें'));
    const note=(v.note||'').trim(), olds={};let n=0;
    ls.forEach(l=>{const from=+l.fo, due=keep&&l.next&&l.next>=T0()?l.next:keep?T0():v.d;
      if(l.stg==='lost'){l.stg='fu';l.lostWhy=''}
      l.fo=to;l.br=(empOf(to)||{}).branch||l.br;l.next=due;l.moves=0;l.asg={d:T0(),by:meId(),from,to,note,why:v.why||''};
      (l.log=l.log||[]).push({d:T0(),tm:hhmm(),t:`${L('Assigned','असाइन')}: ${enm(from)||'?'} → ${enm(to)} · ${L('follow-up','फ़ॉलो-अप')} ${fd(due)}${note?' · "'+note+'"':''}${v.why?' · '+v.why:''}`,by:meId(),kind:'asg',from,to,mgr:1});
      if(from&&from!==to)(olds[from]=olds[from]||[]).push(l.co);n++;audit('New Clients','Assigned',l.co,`${enm(from)} → ${enm(to)} ${due}`)});
    if(to!==meId())notify([to],`${L('Clients assigned to you','आपको क्लाइंट असाइन')} (${n}): ${ls.slice(0,4).map(l=>l.co).join(', ')}${n>4?' …':''}${note?' · "'+note+'"':''}`,{page:'sales',tab:'fu'},'SLASG|'+to+'|'+T0()+'|'+ls.map(l=>l.id).join('.'));
    Object.keys(olds).forEach(o=>{if(+o===meId())return;notify([+o],`${L('Clients moved to','क्लाइंट दिए गए')} ${enm(to)}: ${olds[o].slice(0,4).join(', ')}${olds[o].length>4?' …':''}`,{page:'sales'},'SLASGO|'+o+'|'+T0()+'|'+to+'|'+olds[o].length)});
    SL.sel=new Set();close();toast(n+' '+L('clients assigned to ','क्लाइंट असाइन: ')+enm(to));render()});
  const bg=[...document.querySelectorAll('.modal-bg')].pop();if(!bg)return;const di=bg.querySelector('[name=d]'), kp=bg.querySelector('[name=keep]');
  bg.querySelectorAll('[data-asgd]').forEach(b=>b.onclick=()=>{bg.querySelectorAll('[data-asgd]').forEach(x=>x.classList.toggle('on',x===b));const k=b.dataset.asgd;kp.value=k==='keep'?'1':'';di.disabled=k==='keep';if(k!=='keep')di.value=ad(T0(),+k)});
  di.onchange=()=>{bg.querySelectorAll('[data-asgd]').forEach(x=>x.classList.remove('on'));kp.value=''}}
/* ---------- My Clients ---------- */
const listOf=()=>SLEAD.filter(l=>isMgr()?seeLead(l)&&(!SL.fo||+l.fo===+SL.fo):+l.fo===meId());
const foPick=()=>{if(!isMgr())return '';const fos=[...new Set(SLEAD.filter(seeLead).map(l=>+l.fo))];return `<select class="inp" data-slfo style="max-width:200px"><option value="">${isHR()?L('All field officers','सभी फ़ील्ड ऑफ़िसर'):L('All my team','मेरी पूरी टीम')}</option>${fos.map(id=>`<option value="${id}" ${+SL.fo===id?'selected':''}>${esc(enm(id)||'?')}</option>`).join('')}</select>`};
const bucketOf=l=>l.sent?'run':l.stg==='lost'?'lost':l.stg==='fu'?'fu':l.stg==='int'?'int':'quo';
function mineHTML(){const all=listOf(), bucket=bucketOf, A=canAsg(), sel=SL.sel=SL.sel instanceof Set?SL.sel:new Set();
  const cnt=k=>all.filter(l=>bucket(l)===k).length, xs=all.filter(l=>SL.cf==='all'||bucket(l)===SL.cf).sort((a,b)=>lastVisit(a)<lastVisit(b)?1:lastVisit(a)>lastVisit(b)?-1:b.id-a.id);
  const k=(lab,v,cf)=>`<div class="card slk pc-k sltk ${SL.cf===cf?'on':''}" data-slcf="${cf}" role="button" tabindex="0"><small>${lab}</small><b>${v}</b><span class="slgo">${L('See list','लिस्ट देखें')} ›</span></div>`;
  const chips=[['all',L('All','सब'),all.length],['fu',stgName('fu'),cnt('fu')],['int',stgName('int'),cnt('int')],['quo',L('Quotation','कोटेशन'),cnt('quo')],['run',L('Active Client','एक्टिव क्लाइंट'),cnt('run')],['lost',stgName('lost'),cnt('lost')]];
  const nxt=l=>!open_(l)||!l.next?'—':l.next<T0()?`<span class="pill p-bad">${fd(l.next)} · ${L('overdue','ओवरड्यू')}</span>`:l.next===T0()?`<span class="pill p-warn">${L('Today','आज')}</span>`:fd(l.next);
  const cur=l=>l.cur==='agency'?(l.agency||L('Agency','एजेंसी')):l.cur==='inhouse'?L('Own guards','अपने गार्ड'):L('None','नहीं');
  return `<div class="slks">${k(L('Visited','विज़िट किए'),all.length,'all')}${k(stgName('int'),cnt('int'),'int')}${k(L('Quotation','कोटेशन'),cnt('quo'),'quo')}${k(L('Active Client','एक्टिव क्लाइंट'),cnt('run'),'run')}${k(stgName('lost'),cnt('lost'),'lost')}</div>
  <div class="tools"><input class="inp" data-slq placeholder="${L('Search company, area, mobile','कंपनी, एरिया, मोबाइल से खोजें')}" value="${esc(SL.q)}" style="flex:1;min-width:12em">${foPick()}<button class="btn btn-o btn-s" data-slxl="clients">⬇ Excel</button></div>
  <div class="slchips" style="margin-bottom:10px">${chips.map(([k,s,n])=>`<button class="slchip ${SL.cf===k?'on':''}" data-slcf="${k}">${esc(s)} · ${n}</button>`).join('')}</div>
  ${A&&sel.size?`<div class="slasgbar"><b>${sel.size} ${L('selected','चुने')}</b><span style="flex:1"></span><button class="btn btn-o btn-s" data-slsel="none">${L('Clear','हटाएँ')}</button><button class="btn btn-s" data-slasg style="background:#fff;color:var(--teal)">${L('Assign follow-up','फ़ॉलो-अप असाइन करें')} ›</button></div>`:''}
  <div class="card tw" style="padding:0"><table class="tbl sltbl"><thead><tr>${A?`<th data-slsel="all" style="width:30px;cursor:pointer" title="${L('Select all shown','दिख रहे सब चुनें')}"><input type="checkbox" ${xs.filter(asgOk).length&&xs.filter(asgOk).every(l=>sel.has(l.id))?'checked':''}></th>`:''}<th>${L('Company','कंपनी')}</th><th>${L('Last visit','आख़िरी विज़िट')}</th><th>${L('Stage','स्टेज')}</th><th class="slh">${L('Security now','अभी सिक्योरिटी')}</th><th class="slh">${L('Guards','गार्ड')}</th>${isMgr()?`<th class="slh">${L('Field officer','फ़ील्ड ऑफ़िसर')}</th>`:''}<th>${L('Next follow-up','अगला फ़ॉलो-अप')}</th></tr></thead><tbody>
  ${xs.map(l=>{const sv=stView(l);return `<tr data-slopen="${l.id}" data-q="${esc([l.co,l.area,l.mob,l.rep,l.agency].join(' ').toLowerCase())}" style="cursor:pointer${sel.has(l.id)?';background:var(--teal-l)':''}">${A?`<td data-slsel="${asgOk(l)?l.id:''}" style="width:30px">${asgOk(l)?`<input type="checkbox" ${sel.has(l.id)?'checked':''}>`:''}</td>`:''}<td><b>${esc(l.co)}</b>${l.temp==='hot'&&open_(l)?' <span class="pill p-bad" style="font-size:10.5px">Hot</span>':''}<small>${esc(l.area||nmOf(TYP,l.typ)||'')}</small></td><td class="slnw">${fd(lastVisit(l))}</td><td><span class="pill ${sv[1]}">${esc(sv[0])}</span></td><td class="slh">${esc(cur(l))}</td><td class="slh slnw">${(l.m||0)+(l.f||0)||'—'}</td>${isMgr()?`<td class="slh">${esc(enm(l.fo))}</td>`:''}<td class="slnw">${nxt(l)}</td></tr>`}).join('')||`<tr><td colspan="8" class="slempty">${all.length?L('Nothing in this list','इस लिस्ट में कुछ नहीं'):L('No client yet. Add the first one with "Add new client".','अभी कोई क्लाइंट नहीं। "नया क्लाइंट जोड़ें" से पहला जोड़ें।')}</td></tr>`}</tbody></table></div>
  ${isMgr()?`<small class="slnote">${L('This is the master list of all clients visited by the field officers.','यह फ़ील्ड ऑफ़िसरों के विज़िट किए सभी क्लाइंट की मास्टर लिस्ट है।')}${A?' '+L('Tick clients to give their follow-up to another field officer.','क्लाइंट पर टिक करके उनका फ़ॉलो-अप दूसरे फ़ील्ड ऑफ़िसर को दें।'):''}</small>`:''}`}
/* ---------- My Follow-ups ---------- */
function fuHTML(){const all=listOf(), t=T0(), op=all.filter(l=>open_(l)&&l.next).sort((a,b)=>a.next<b.next?-1:a.next>b.next?1:0);
  const UPD=7, od=op.filter(l=>l.next<t), td=op.filter(l=>l.next===t), up=op.filter(l=>l.next>t&&l.next<=ad(t,UPD)), later=op.filter(l=>l.next>ad(t,UPD)), since=ad(t,-30);
  const logs=k=>all.flatMap(l=>(l.log||[]).filter(x=>x.kind===k&&x.d>=since).map(x=>({x,l}))).sort((a,b)=>a.x.d<b.x.d?1:a.x.d>b.x.d?-1:0);
  const done=logs('visit').filter(z=>!z.x.first), mv=logs('move');
  const card=l=>{const late=l.next<t, n=days(t,l.next), k=late?'var(--bad)':l.next===t?'var(--warn)':l.next>ad(t,UPD)?'var(--line)':'var(--teal)', last=(l.log||[]).filter(x=>x.t).slice(-1)[0], dt=new Date(l.next+'T00:00:00');
    return `<div class="slfu" style="--k:${k}"><div class="sld"><b>${dt.getDate()}</b><small>${fm(l.next).slice(0,3)}</small></div><div style="min-width:0"><b data-slopen="${l.id}" style="cursor:pointer">${esc(l.co)}</b> <span class="pill ${late?'p-bad':l.next===t?'p-warn':'p-teal'}">${late?(-n)+' '+L('days late','दिन लेट'):l.next===t?L('Today','आज'):n===1?L('Tomorrow','कल'):L('in','')+' '+n+' '+L('days','दिन बाद')}</span>${l.moves?` <span class="pill sl-m">${L('moved','बढ़ी')} ${l.moves}×</span>`:''}${asgFresh(l)?` <span class="pill p-warn">${+l.fo===meId()?L('Assigned to you','आपको असाइन'):L('Assigned','असाइन')}</span>`:''}<small>${esc(l.area||'')} · ${esc(stView(l)[0])}${isMgr()?' · '+esc(enm(l.fo)):''}</small>${asgFresh(l)&&l.asg.note?`<small style="background:var(--bg);border-radius:6px;padding:3px 7px;margin-top:3px">📝 ${esc(enm(l.asg.by))}: “${esc(l.asg.note.slice(0,140))}”</small>`:last?`<small>“${esc(last.t.slice(0,90))}”</small>`:''}</div>
     <div class="sla">${canEdit(l)?`<button class="btn btn-p btn-s" data-slfuv="${l.id}">${L('Start visit','विज़िट शुरू')}</button><button class="btn btn-o btn-s" data-slmv="${l.id}">${L('Move date','तारीख़ बढ़ाएँ')}</button>`:''}</div></div>`};
  const hist=({x,l})=>`<div class="slfu" style="--k:${x.kind==='move'?'var(--warn)':'var(--ok)'}"><div class="sld"><b>${+x.d.slice(8)}</b><small>${fm(x.d).slice(0,3)}</small></div><div style="min-width:0"><b data-slopen="${l.id}" style="cursor:pointer">${esc(l.co)}</b> <span class="pill ${x.kind==='move'?'p-warn':'p-ok'}">${x.kind==='move'?L('Date moved to ','तारीख़ बढ़ी: ')+fd(x.to):x.first?L('First visit','पहली विज़िट'):L('Done','हो गया')}</span>${x.far?` <span class="pill p-bad">⚠ ${mDist(x.dist)}</span>`:''}
     <small>${x.kind==='visit'?`${x.photo?L('photo','फ़ोटो')+' ✓':L('no photo','फ़ोटो नहीं')} · ${x.gps?(x.dist!=null?mDist(x.dist)+' '+(x.far?'':'✓'):L('location','लोकेशन')+' ✓'):L('no location','लोकेशन नहीं')}`:''}${isMgr()?' · '+esc(enm(x.by)):''}${x.tm?' · '+x.tm:''}</small><small>“${esc((x.t||'').slice(0,90))}”</small></div><div class="sla"><button class="btn btn-o btn-s" data-slopen="${l.id}">${L('View','देखें')}</button></div></div>`;
  const grp=(h,xs,f)=>xs.length?`<div class="slgrp">${h} · ${xs.length}</div>${xs.map(f).join('')}`:'';
  const chips=[['now',L('To do now','अभी करना है'),od.length+td.length],['od',L('Overdue','ओवरड्यू'),od.length],['today',L('Today','आज'),td.length],['up',L('Coming up','आने वाले')+` (${UPD} ${L('days','दिन')})`,up.length],['later',L('Later','बाद में'),later.length],['|'],['done',L('Done','हो गए'),done.length],['mv',L('Date moved','तारीख़ बढ़ाई'),mv.length]];
  const f=['now','od','today','up','later','done','mv'].includes(SL.ff)?SL.ff:'now', body=f==='od'?grp(L('Overdue','ओवरड्यू'),od,card):f==='today'?grp(L('Today','आज'),td,card):f==='up'?grp(L('Coming up in the next 7 days','अगले 7 दिन में आने वाले'),up,card):f==='later'?grp(L('Later: more than 7 days away','बाद में: 7 दिन से ज़्यादा दूर'),later,card):f==='done'?grp(L('Follow-ups done in the last 30 days','पिछले 30 दिन में हुए फ़ॉलो-अप'),done,hist):f==='mv'?grp(L('Date moved in the last 30 days','पिछले 30 दिन में तारीख़ बढ़ाई'),mv,hist)
    :grp(L('Overdue','ओवरड्यू'),od,card)+grp(L('Today','आज'),td,card);
  return `<div class="tools">${foPick()}</div><div class="slchips" style="margin-bottom:6px">${chips.map(([k,s,n])=>k==='|'?'<span class="slsep"></span>':`<button class="slchip ${f===k?'on':''}" data-slff="${k}" style="${k==='od'&&n&&f!==k?'color:var(--bad)':''}">${esc(s)} · ${n}</button>`).join('')}</div>
  ${body||`<div class="card slempty">${f==='now'?L('Nothing due today.','आज कुछ बाकी नहीं।')+(up.length||later.length?` ${L('Coming up','आने वाले')}: ${up.length} · ${L('Later','बाद में')}: ${later.length}`:''):L('Nothing here','यहाँ कुछ नहीं')}</div>`}
  <small class="slnote">${L('Each follow-up is in one place: Later (more than 7 days away), then Coming up (the last 7 days), then Today, and Overdue if the date passes without a visit. A follow-up visit goes to Done and its next date starts again. The first visit is in the Clients tab. A reminder for overdue goes every morning.','हर फ़ॉलो-अप एक ही जगह रहता है: बाद में (7 दिन से ज़्यादा दूर), फिर आने वाले (आख़िरी 7 दिन), फिर आज, और बिना विज़िट तारीख़ निकल जाए तो ओवरड्यू। फ़ॉलो-अप विज़िट हो जाए तो वो हो गए में जाती है और अगली तारीख़ फिर से शुरू होती है। पहली विज़िट Clients टैब में है। ओवरड्यू की याद हर सुबह जाती है।')}</small>`}
/* ---------- team report: the work of each field officer in a period ---------- */
function perRange(p=SL.per||'month',pf=SL.pf,pt=SL.pt){const t=T0(), d=new Date(t+'T00:00:00');
  if(p==='today')return [t,t];if(p==='week'){const k=(d.getDay()+6)%7;return [ad(t,-k),t]}
  if(p==='prev'){const y=+t.slice(0,4), m=+t.slice(5,7), py=m===1?y-1:y, pm=m===1?12:m-1, last=new Date(py,pm,0).getDate();return [`${py}-${String(pm).padStart(2,'0')}-01`,`${py}-${String(pm).padStart(2,'0')}-${String(last).padStart(2,'0')}`]}
  if(p==='custom'&&pf&&pt)return pf<=pt?[pf,pt]:[pt,pf];return [t.slice(0,8)+'01',t]}
/* the records behind every number of the team report, so a box or a number can open its list */
const teamLeads=()=>SLEAD.filter(l=>seeLead(l)&&(!isHR()||!SL.br||String(l.br)===SL.br));
function teamItems(ls){const [a,b]=perRange(), inP=d=>!!d&&d>=a&&d<=b, t=T0(), o={visits:[],nw:[],fu:[],od:[],mv:[],far:[],intr:[],quo:[],site:[]};
  ls.forEach(l=>{const lg=l.log||[];
    lg.filter(x=>inP(x.d)).forEach(x=>{if(x.kind==='visit'){o.visits.push({d:x.d,tm:x.tm,l,x});if(!x.first)o.fu.push({d:x.d,tm:x.tm,l,x});if(x.far)o.far.push({d:x.d,tm:x.tm,l,x})}
      if(x.kind==='move')o.mv.push({d:x.d,tm:x.tm,l,x});if(x.to==='int')o.intr.push({d:x.d,tm:x.tm,l,x})});
    if(inP(l.at)){o.nw.push({d:l.at,l,x:lg.find(x=>x.first)});if(l.st0==='int')o.intr.push({d:l.at,l,x:lg.find(x=>x.first)})}
    if(open_(l)&&l.next&&l.next<t)o.od.push({d:l.next,l,od:1});
    const qs=(l.q||[]).filter(q=>inP(q.d));if(qs.length)o.quo.push({d:qs[qs.length-1].d,l,q:qs[qs.length-1]});
    if(l.sent&&inP(l.sentAt||l.won))o.site.push({d:l.sentAt||l.won,l})});
  return o}
/* a visit, a date moved or a quotation counts for the person who did it, so a client given to another field officer keeps the old work in the old name; overdue is the present field officer's */
const itWho=it=>+(it.od?it.l.fo:(it.x&&it.x.by)||(it.q&&it.q.by)||it.l.by||it.l.fo);
function teamRows(){const ls=teamLeads(), all=teamItems(ls), by={}, keys=Object.keys(all), sel=id=>!SL.tfo||id===+SL.tfo;
  keys.forEach(k=>all[k].forEach(it=>{const id=itWho(it);it.fo=id;if(!sel(id))return;const o=by[id]||(by[id]={});(o[k]=o[k]||[]).push(it)}));
  ls.forEach(l=>{if(sel(+l.fo))by[+l.fo]=by[+l.fo]||{}});
  return Object.keys(by).map(Number).map(id=>{const it={};keys.forEach(k=>it[k]=by[id][k]||[]);const lastV=ls.flatMap(l=>visits(l).filter(x=>+(x.by||l.fo)===id).map(x=>x.d)).sort().pop()||'', r={id,br:(empOf(id)||{}).branch,last:lastV,items:it};
    keys.forEach(k=>r[k]=it[k].length);return r}).sort((x,y)=>y.visits-x.visits||y.od-x.od)}
const TCOLS=()=>[['visits',L('Visits','विज़िट')],['nw',L('New clients','नए क्लाइंट')],['fu',L('Follow-ups done','फ़ॉलो-अप किए')],['od',L('Overdue now','अभी ओवरड्यू')],['mv',L('Date moved','तारीख़ बढ़ाई')],['far',L('Far from client','क्लाइंट से दूर')],['intr',L('Interested','इंटरेस्टेड')],['quo',L('Quotation','कोटेशन')],['site',L('Sites made','साइट बनी')]];
function teamHTML(){const rows=teamRows(), [a,b]=perRange(), sum=k=>rows.reduce((x,r)=>x+r[k],0), cols=TCOLS();
  const brs=isHR()?[...new Set(SLEAD.map(l=>String(l.br)))]:[];
  const per=[['today',L('Today','आज')],['week',L('This week','इस हफ़्ते')],['month',L('This month','इस महीने')],['prev',L('Last month','पिछला महीना')],['custom',L('Dates','तारीख़')]];
  return `<div class="tools"><div class="slchips">${per.map(([k,s])=>`<button class="slchip ${(SL.per||'month')===k?'on':''}" data-slper="${k}">${s}</button>`).join('')}</div>
   ${(SL.per==='custom')?`<input class="inp" type="date" data-slpf value="${esc(SL.pf||a)}" style="width:auto"><span>–</span><input class="inp" type="date" data-slpt value="${esc(SL.pt||b)}" style="width:auto">`:`<small style="color:var(--muted)">${fd(a)} – ${fd(b)}</small>`}
   ${isHR()?`<select class="inp" id="slBr" style="max-width:200px"><option value="">${L('All branches','सभी ब्रांच')}</option>${brs.map(x=>`<option value="${esc(x)}" ${SL.br===x?'selected':''}>${esc(brName(x))}</option>`).join('')}</select>`:''}
   ${isMgr()?`<select class="inp" data-sltfo style="max-width:200px"><option value="">${L('All field officers','सभी फ़ील्ड ऑफ़िसर')}</option>${[...new Set(teamLeads().map(l=>+l.fo))].sort((x,y)=>enm(x).localeCompare(enm(y))).map(id=>`<option value="${id}" ${+SL.tfo===id?'selected':''}>${esc(enm(id)||'?')}</option>`).join('')}</select>`:''}
   <button class="btn btn-o btn-s" data-slxl="team" style="margin-left:auto">⬇ Excel</button></div>
  <div class="slks">${cols.map(([k,s])=>`<div class="card slk pc-k sltk ${SL.tk===k&&!SL.tkfo?'on':''}" data-sltk="${k}" role="button" tabindex="0"><small>${s}</small><b style="${['od','far'].includes(k)&&sum(k)?'color:var(--bad)':''}">${sum(k)}</b><span class="slgo">${L('See list','लिस्ट देखें')} ›</span></div>`).join('')}</div>
  ${SL.tk?tDetail(rows):''}
  <div class="card tw" style="padding:0"><table class="tbl sltbl"><thead><tr><th>${L('Field officer','फ़ील्ड ऑफ़िसर')}</th>${cols.map(([,h])=>`<th style="text-align:right">${h}</th>`).join('')}<th>${L('Last visit','आख़िरी विज़िट')}</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td><b data-slgofo="${r.id}" style="cursor:pointer;color:var(--teal)">${esc(enm(r.id)||'?')}</b><small>${esc(brName(r.br))}</small></td>${cols.map(([x])=>`<td style="text-align:right">${r[x]?`<button class="${['od','far'].includes(x)?'pill p-bad':'sltn'}${SL.tk===x&&+SL.tkfo===r.id?' on':''}" data-sltk="${x}" data-sltkfo="${r.id}">${r[x]}</button>`:0}</td>`).join('')}<td class="slnw">${fd(r.last)}</td></tr>`).join('')||`<tr><td colspan="11" class="slempty">${L('No field work yet','अभी कोई फ़ील्ड वर्क नहीं')}</td></tr>`}</tbody></table></div>
  <small class="slnote">${L('Click a box or any number to see its list. Click a name to see all the clients of that person. Overdue is as of today; the other numbers are for the dates above. Far from client: the follow-up photo was taken more than 300 m from the place of the first visit.','किसी बॉक्स या नंबर पर क्लिक करें तो उसकी लिस्ट दिखेगी। नाम पर क्लिक करें तो उस व्यक्ति के सारे क्लाइंट दिखेंगे। ओवरड्यू आज तक का है; बाकी नंबर ऊपर की तारीख़ों के हैं। क्लाइंट से दूर: फ़ॉलो-अप की फ़ोटो पहली विज़िट की जगह से 300 m से ज़्यादा दूर ली गई।')}</small>`}
/* the list behind a box or a number of the team report */
function tdItems(rows){const k=SL.tk, rs=SL.tkfo?rows.filter(r=>r.id===+SL.tkfo):rows;return rs.flatMap(r=>r.items[k]||[]).sort((x,y)=>(y.d+(y.tm||'')).localeCompare(x.d+(x.tm||'')))}
function tdLine(it){const l=it.l, x=it.x, k=SL.tk, said=x&&x.t?x.t:(()=>{const v=visits(l).slice(-1)[0];return v&&v.t||''})();
  const kind=k==='mv'?`<span class="pill p-warn">${L('Date moved','तारीख़ बढ़ी')}</span> → ${fd(x.to)}`:k==='od'?`<span class="pill p-bad">${days(l.next,T0())} ${L('days late','दिन देर')}</span>`:k==='quo'?`${L('Quotation','कोटेशन')} V${it.q.v||''}${it.q.rate?' · ₹'+Number(it.q.rate).toLocaleString('en-IN'):''}`:k==='site'?`<span class="pill p-ok">${L('Site made','साइट बनी')}</span>`
    :x&&x.kind==='visit'?`<span class="pill ${x.first?'p-ok':'sl-b'}">${x.first?L('First visit','पहली विज़िट'):L('Follow-up','फ़ॉलो-अप')}</span>${x.far?` <span class="pill p-bad">${L('Far','दूर')} ${mDist(x.dist)}</span>`:''}`:k==='nw'?`<span class="pill p-ok">${L('First visit','पहली विज़िट')}</span>`:'';
  return {kind,said,txt:[l.co,l.area,enm(it.fo||l.fo),brName(l.br),said].join(' ').toLowerCase()}}
function tDetail(rows){const cols=TCOLS(), c=cols.find(x=>x[0]===SL.tk);if(!c)return '';const xs=tdItems(rows), [a,b]=perRange(), q=(SL.tq||'').trim().toLowerCase();
  const scope=[SL.tk==='od'?L('as of today','आज तक'):`${fd(a)} – ${fd(b)}`,isHR()?(SL.br?brName(SL.br):L('All branches','सभी ब्रांच')):'',SL.tkfo?enm(SL.tkfo):SL.tfo?enm(SL.tfo):L('All field officers','सभी फ़ील्ड ऑफ़िसर')].filter(Boolean).join(' · ');
  return `<div class="card" id="slTd" style="padding:12px 14px;margin-bottom:12px"><div class="tools" style="margin-bottom:6px"><h3 style="margin:0">${esc(c[1])} · ${xs.length}</h3><small style="color:var(--muted)">${esc(scope)}</small>
   <input class="inp" data-sltq placeholder="${L('Search company, area, name','कंपनी, एरिया, नाम से खोजें')}" value="${esc(SL.tq||'')}" style="flex:1;min-width:11em;max-width:22em"><button class="btn btn-o btn-s" data-slxl="tdetail">⬇ Excel</button><button class="btn btn-o btn-s" data-sltk="">✕ ${L('Close','बंद करें')}</button></div>
   <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${SL.tk==='od'?L('Was due','तय तारीख़'):L('Date','तारीख़')}</th><th>${L('Company','कंपनी')}</th><th>${L('Field officer','फ़ील्ड ऑफ़िसर')}</th><th>${L('Branch','ब्रांच')}</th><th>${L('What','क्या')}</th><th>${L('What was said','क्या बात हुई')}</th><th>${L('Stage now','अभी स्टेज')}</th></tr></thead><tbody>
   ${xs.map(it=>{const l=it.l, z=tdLine(it), sv=stView(l);return `<tr data-q="${esc(z.txt)}" ${q&&!z.txt.includes(q)?'hidden':''}><td class="slnw">${fd(it.d)}${it.tm?' '+esc(it.tm):''}</td><td><b data-slopen="${l.id}" style="cursor:pointer;color:var(--teal)">${esc(l.co)}</b><small style="display:block;color:var(--muted)">${esc(l.area||'')}</small></td><td>${esc(enm(it.fo||l.fo))}</td><td>${esc(brName(l.br))}</td><td>${z.kind}</td><td style="max-width:22em">${esc(z.said)}</td><td><span class="pill ${sv[1]}">${esc(sv[0])}</span></td></tr>`}).join('')||`<tr><td colspan="7" class="slempty">${L('Nothing here','यहाँ कुछ नहीं')}</td></tr>`}</tbody></table></div></div>`}
/* ---------- Excel ---------- */
function toXl(kind){if(typeof xlsxLib!=='function')return toast(L('Excel is not available','Excel उपलब्ध नहीं'));
  xlsxLib().then(()=>{let aoa, name;
    if(kind==='tdetail'){const c=TCOLS().find(x=>x[0]===SL.tk), q=(SL.tq||'').trim().toLowerCase();aoa=[[L('Date','तारीख़'),L('Time','समय'),L('Company','कंपनी'),L('Area','एरिया'),L('Field officer','फ़ील्ड ऑफ़िसर'),L('Branch','ब्रांच'),L('What','क्या'),L('What was said','क्या बात हुई'),L('Stage now','अभी स्टेज')],
      ...tdItems(teamRows()).map(it=>[it,tdLine(it)]).filter(([,z])=>!q||z.txt.includes(q)).map(([it,z])=>[it.d,it.tm||'',it.l.co,it.l.area||'',enm(it.fo||it.l.fo),brName(it.l.br),z.kind.replace(/<[^>]+>/g,''),z.said,stView(it.l)[0]])];name=`${(c?c[1]:'List').replace(/[^A-Za-z0-9]+/g,'-')}-${T0()}.xlsx`}
    else if(kind==='quotes'){const qs=SL.qs||'all', qq=(SL.qq||'').trim().toLowerCase(), st=l=>(QST().find(x=>x[0]===qSt(l))||[])[1]||'';aoa=[[L('Latest date','आख़िरी तारीख़'),L('Company','कंपनी'),L('Area','एरिया'),L('Field officer','फ़ील्ड ऑफ़िसर'),L('Branch','ब्रांच'),L('Guards','गार्ड'),L('Versions','वर्ज़न'),L('Rate now / guard','अभी रेट / गार्ड'),'GST',L('Month with GST','महीना GST सहित'),L('Status','स्टेटस'),L('Days waiting','इंतज़ार दिन'),L('Reason','कारण')],
      ...qLeads().filter(l=>(qs==='all'||qSt(l)===qs)&&(!qq||[l.co,l.area,enm(l.fo),brName(l.br)].join(' ').toLowerCase().includes(qq))).map(l=>{const q=lastQ(l);return [q.d,l.co,l.area||'',enm(l.fo),brName(l.br),qGuards(l),l.q.map(x=>'V'+x.v+' '+x.rate+(x.d?' ('+x.d+')':'')).join(' → '),+q.rate||0,q.gst===false?'No':'18%',Math.round(qMonth(l,q)),st(l),qWait(l)==null?'':qWait(l),l.stg==='lost'?l.lostWhy||'':'']})];name=`Quotations-${T0()}.xlsx`}
    else if(kind==='team'){const [a,b]=perRange(), cols=TCOLS();aoa=[[L('Field officer','फ़ील्ड ऑफ़िसर'),L('Branch','ब्रांच'),...cols.map(c=>c[1]),L('Last visit','आख़िरी विज़िट')],...teamRows().map(r=>[enm(r.id),brName(r.br),...cols.map(c=>r[c[0]]),r.last])];name=`Team-report-${a}-to-${b}.xlsx`}
    else{const xs=listOf().filter(l=>SL.cf==='all'||bucketOf(l)===SL.cf);aoa=[[L('Company','कंपनी'),L('Area','एरिया'),L('Type','प्रकार'),L('Field officer','फ़ील्ड ऑफ़िसर'),L('Stage','स्टेज'),L('First visit','पहली विज़िट'),L('Last visit','आख़िरी विज़िट'),L('Visits','विज़िट'),L('Date moved','तारीख़ बढ़ी'),L('Next follow-up','अगला फ़ॉलो-अप'),L('Days overdue','दिन ओवरड्यू'),L('Met','मिले'),L('Mobile','मोबाइल'),'GSTIN',L('Security now','अभी सिक्योरिटी'),L('Guards needed','गार्ड चाहिए'),L('Latest rate','आख़िरी रेट')],
      ...xs.map(l=>[l.co,l.area||'',nmOf(TYP,l.typ),enm(l.fo),stView(l)[0],l.at||'',lastVisit(l),visits(l).length,(l.log||[]).filter(x=>x.kind==='move').length,open_(l)?l.next||'':'',open_(l)&&l.next&&l.next<T0()?days(l.next,T0()):'',[l.rep,l.desig].filter(Boolean).join(', '),l.mob||'',l.gst||'',l.cur==='agency'?(l.agency||'Agency'):l.cur==='inhouse'?'Own guards':'None',(+l.m||0)+(+l.f||0),(lastQ(l)||{}).rate||''])];name=`Clients-${T0()}.xlsx`}
    const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!cols']=aoa[0].map((h,i)=>({wch:i===0?28:14}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,kind==='team'?'Team report':kind==='quotes'?'Quotations':'Clients');XLSX.writeFile(wb,name);audit('New Clients','Excel',kind,'')}).catch(()=>toast(L('The Excel library could not load','Excel लाइब्रेरी लोड नहीं हुई')))}
/* ---------- pipeline ---------- */
function pipeHTML(){const ls=SLEAD.filter(l=>seeLead(l)&&(!SL.fo||+l.fo===+SL.fo)), lost=ls.filter(l=>l.stg==='lost'), cols=[...STG.map(x=>x[0]),'lost'], pk=cols.includes(SL.pk)?SL.pk:'';
  const head=(k,n)=>`<div class="slpkh ${pk===k?'on':''}" data-slpk="${k}" role="button" tabindex="0"><b style="font-size:13px">${esc(stgName(k))}</b><span class="pill">${n}</span></div>`;
  const xs=pk?ls.filter(l=>l.stg===pk).sort((a,b)=>lastVisit(a)<lastVisit(b)?1:-1):[];
  const list=pk?`<div class="card" id="slPk" style="padding:12px 14px;margin-top:12px"><div class="tools" style="margin-bottom:6px"><h3 style="margin:0">${esc(stgName(pk))} · ${xs.length}</h3><div style="flex:1"></div><button class="btn btn-o btn-s" data-slpk="">✕ ${L('Close','बंद करें')}</button></div>
   <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${L('Company','कंपनी')}</th><th>${L('Field officer','फ़ील्ड ऑफ़िसर')}</th><th>${L('Branch','ब्रांच')}</th><th>${L('Last visit','आख़िरी विज़िट')}</th><th>${pk==='lost'?L('Reason','कारण'):L('Next follow-up','अगला फ़ॉलो-अप')}</th><th style="text-align:right">${L('Guards','गार्ड')}</th><th style="text-align:right">${L('Latest rate','आख़िरी रेट')}</th></tr></thead><tbody>
   ${xs.map(l=>{const q=lastQ(l), g=l.req?l.req.tot:(+l.m||0)+(+l.f||0);return `<tr data-slopen="${l.id}" style="cursor:pointer"><td><b style="color:var(--teal)">${esc(l.co)}</b><small style="display:block;color:var(--muted)">${esc(l.area||'')}</small></td><td>${esc(enm(l.fo))}</td><td>${esc(brName(l.br))}</td><td class="slnw">${fd(lastVisit(l))}</td><td>${pk==='lost'?esc(l.lostWhy||''):l.next?`${fd(l.next)}${l.next<T0()&&open_(l)?` <span class="pill p-bad">${L('late','लेट')}</span>`:''}`:'—'}</td><td style="text-align:right">${g||'—'}</td><td style="text-align:right">${q&&q.rate?'₹'+Number(q.rate).toLocaleString('en-IN'):'—'}</td></tr>`}).join('')||`<tr><td colspan="7" class="slempty">${L('Nothing here','यहाँ कुछ नहीं')}</td></tr>`}</tbody></table></div></div>`:'';
  return `${isMgr()?`<div class="tools">${foPick()}</div>`:''}<div style="display:grid;grid-template-columns:repeat(5,minmax(160px,1fr));gap:10px;overflow-x:auto;padding-bottom:6px">${STG.map(([k])=>{const xs=ls.filter(l=>l.stg===k);return `<div class="card" style="margin:0;min-height:160px;padding:10px">${head(k,xs.length)}${xs.map(l=>`<div data-slopen="${l.id}" style="border:1px solid var(--line);border-radius:8px;padding:7px 9px;margin-top:6px;font-size:12px;cursor:pointer;background:var(--bg)"><b style="display:block;font-size:13px">${esc(l.co)}</b>${esc(brName(l.br))} · ${esc(enm(l.fo))}${l.req?`<br>${l.req.tot} ${L('guards','गार्ड')}`:''}</div>`).join('')}</div>`}).join('')}</div>
  ${lost.length?`<div class="card" style="margin-top:12px;padding:10px">${head('lost',lost.length)}</div>`:''}${list}
  <small class="slnote">${L('Click a column name to see the list of its clients. Click a client to open it.','कॉलम के नाम पर क्लिक करें तो उसके क्लाइंट की लिस्ट दिखेगी। क्लाइंट पर क्लिक करें तो वो खुलेगा।')}</small>`}
/* ---------- quotation approval: each version goes through the workflow of TA-22 (Core Setting → Workflow) before it goes to the client ---------- */
const qWfEnsure=()=>{try{if(!WF_TYPES.includes('Quotation'))WF_TYPES.push('Quotation');
  if(!WFD.some(w=>w.id==='WF-031'))WFD.push({id:'WF-031',name:'Quotation: Reporting Manager, then Division Manager',type:'Quotation',st:'Active',steps:[{k:'rm',role:'',multi:''},{k:'role',role:'ROL-003',multi:'first'}]});
  if(!TAR.some(a=>a.id==='TA-22'))TAR.push({id:'TA-22',name:'Quotation',type:'quote',wf:'WF-031',note:'Every quotation version goes through this workflow before it goes to the client. With no workflow selected it goes without approval.',st:'Active'})}catch(e){}};
qWfEnsure();
const qWf=()=>{qWfEnsure();try{const a=TAR.find(x=>x.id==='TA-22'&&x.st==='Active');return a&&a.wf&&WFD.some(w=>w.id===a.wf&&w.st==='Active')?a.wf:''}catch(e){return ''}};
const qInst=x=>{try{return x&&x.inst?WFI.find(i=>+i.id===+x.inst)||null:null}catch(e){return null}};
/* '' no approval needed (made before the workflow, or no workflow), pend, ok, no (rejected or sent back) */
const qAp=x=>{if(!x)return '';const i=qInst(x);if(i)return i.status==='Approved'?'ok':i.status==='Rejected'||i.status==='Sent back'?'no':'pend';return x.ap||''};
const qOk=x=>!x||['','ok'].includes(qAp(x));
const stepNm=s=>s.kind==='rm'?L('Reporting Manager','रिपोर्टिंग मैनेजर'):s.kind==='emp'?enm(s.emp):s.kind==='init'?L('Initiator','शुरू करने वाला'):(()=>{try{return (ROLES.find(r=>r.id===s.role)||{}).name||s.role}catch(e){return s.role||''}})();
/* what the inbox and the record say about one version */
function qInfo(x){const i=qInst(x);if(!i)return {who:'',by:x.apBy||'',why:x.apc||'',at:x.apd||''};
  const done=i.steps.filter(z=>z.decision==='Approved'), bad=i.steps.find(z=>z.decision==='Rejected'||z.decision==='Sent back'), cur=i.status==='Running'?i.steps[i.step]:null;
  return {who:cur?`${(cur.holders||[]).map(h=>enm(h)||'?').join(', ')} (${stepNm(cur)})`:'',since:cur?(i.log.filter(z=>/^Step /.test(z.act)).slice(-1)[0]||{}).at||i.at:'',steps:i.steps,cur:i.step,
    by:done.map(z=>`${enm(z.by)} ${fd(z.at)}`).join(' · '),why:bad?(bad.comment||''):'',whyBy:bad?enm(bad.by):'',at:i.status==='Approved'?(done.slice(-1)[0]||{}).at||'':bad?bad.at:''}}
/* the field officer's copy of the decision, kept on the version so everyone who opens the client sees it */
function qSync(){SLEAD.forEach(l=>(l.q||[]).forEach(x=>{if(!x.inst)return;const a=qAp(x), i=qInst(x);if(!i||x.ap===a)return;const f=qInfo(x);x.ap=a;x.apd=f.at;x.apc=f.why;x.apBy=a==='ok'?f.by:f.whyBy}))}
const qApPill=x=>{const a=qAp(x), f=qInfo(x);return a==='pend'?`<span class="pill p-warn">${L('Approval pending','अप्रूवल बाक़ी')}</span>`:a==='ok'?`<span class="pill p-ok">${L('Approved','मंज़ूर')} ✓</span>${f.by?`<small style="display:block;color:var(--muted)">${esc(f.by)}</small>`:''}`:a==='no'?`<span class="pill p-bad">${L('Rejected','अस्वीकृत')}</span>${f.why?`<small style="display:block;color:var(--muted)">${esc(f.whyBy?f.whyBy+': ':'')}"${esc(f.why)}"</small>`:''}`:'<small style="color:var(--muted)">—</small>'};
WF_ACTIONS.quote={approved:i=>qMark(i,'ok'),rejected:i=>qMark(i,'no'),sentBack:i=>qMark(i,'no')};
function qMark(i,a){const l=leadOf((i.payload||{}).lead), x=l&&(l.q||[]).find(z=>+z.v===+i.payload.v);if(!x)return;const f=qInfo(x);x.ap=a;x.apd=f.at||T0();x.apc=f.why;x.apBy=a==='ok'?f.by:f.whyBy}
/* the approver may not see the client: the inbox shows what was sent with the request */
function qApCard(p){const k=(a,b)=>`<span style="color:var(--muted)">${a}</span><b style="font-weight:${b[1]?700:400}">${b[0]}</b>`, pv=p.prev||[], d=pv.length?(+pv[0].rate)-(+p.rate):0;
  return `<div class="card" style="margin:8px 0;background:var(--bg)"><div style="display:grid;grid-template-columns:minmax(8em,auto) 1fr;gap:4px 12px;font-size:13px">
   ${k(L('Company','कंपनी'),[esc([p.co,p.area].filter(Boolean).join(', ')),1])}${k(L('Field officer','फ़ील्ड ऑफ़िसर'),[esc(enm(p.fo))])}${p.br?k(L('Branch','ब्रांच'),[esc(brName(p.br))]):''}${k(L('Guards','गार्ड'),[esc(p.need||String(p.guards))])}
   ${k(L('Rate / guard / month','रेट / गार्ड / माह'),[rs(p.rate)+(p.gst===false?' · '+L('without GST','बिना GST'):''),1])}${k(L('Month with GST','महीना GST सहित'),[rs(p.month),1])}
   ${pv.length?k(L('Earlier versions','पहले के वर्ज़न'),[pv.map(z=>`V${z.v} ${rs(z.rate)}${z.ap==='no'?' ('+L('rejected','अस्वीकृत')+')':''}`).join(' → ')]):''}${pv.length?k(L('Rate came down','रेट कम हुआ'),[d>0?`${rs(d)} / ${L('guard','गार्ड')} (${(d*100/pv[0].rate).toFixed(1)}%)`:d<0?`${L('went up','बढ़ा')} ${rs(-d)}`:'—']):''}
   ${p.cur?k(L('They pay now','अभी कितना देते हैं'),[esc(p.cur)]):''}</div></div>`}
/* what the approver sees in the Inbox and in the approval pop-up: the facts, then the quotation itself (a draft until approved) */
function qApView(i){const p=i.payload||{}, l=leadOf(p.lead), x=l&&(l.q||[]).find(z=>+z.v===+p.v);let h=qApCard(p);
  if(l&&x){const dr=qAp(x)!=='ok', k=l.id+':'+x.v+':'+(dr?1:0);qNo(l);
    h+=`<div class="tools" style="margin:6px 0"><button type="button" class="btn btn-o btn-s" data-slqdl="${k}">⬇ ${L('Download PDF','PDF डाउनलोड')}</button><button type="button" class="btn btn-o btn-s" data-slqbig="${k}">⛶ ${L('Open on a full page','पूरे पेज पर खोलें')}</button></div>
     <div style="background:#eef3f3;border-radius:8px;padding:8px"><iframe title="Quotation" srcdoc="${esc(qPage(l,x,dr))}" style="width:100%;height:560px;border:0;background:#fff;border-radius:4px"></iframe></div>`}
  return h}
window.IBDET=(i)=>i&&i.action==='quote'?qApView(i):'';
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-slqdl],[data-slqbig]');if(!b)return;ev.preventDefault();const [li,v,dr]=(b.dataset.slqdl||b.dataset.slqbig).split(':'), l=leadOf(+li), x=l&&(l.q||[]).find(z=>+z.v===+v);if(!l||!x)return;
  if(b.dataset.slqdl)return qPdf(l,x,dr==='1');const w=window.open('','_blank');if(!w)return toast(L('Allow pop-ups to open the full page','पूरा पेज खोलने के लिए पॉप-अप की अनुमति दें'));w.document.open();w.document.write(qPage(l,x,dr==='1'));w.document.close()});
try{const _wm=wfTaskModal;wfTaskModal=function(id){const r=_wm.apply(this,arguments);try{const tk=TASKS.find(x=>x.id===id), i=tk&&WFI.find(x=>x.id===tk.inst);if(i&&i.action==='quote'){const bs=document.querySelectorAll('.modal-bg'), p=bs.length&&bs[bs.length-1].querySelector('.modal > p');if(p){p.insertAdjacentHTML('afterend',qApView(i));const m=bs[bs.length-1].querySelector('.modal');if(m)m.style.maxWidth='860px'}}}catch(e){}return r}}catch(e){}
/* a render after the saved settings load must find the quotation workflow again */
try{const _rq=render;render=function(){qWfEnsure();return _rq.apply(this,arguments)}}catch(e){}
/* ---------- quotation PDF on the company letterhead ---------- */
window.SLQT=window.SLQT||{};
const QT0={days:30,intro:'Thank you for the meeting. As discussed, we are pleased to quote for the security services below.',terms:'Rates are for one guard per month for the shift shown. Weekly offs are covered by relievers.\nRates include PF, ESIC, bonus and uniform as per law.\nGST at 18% is extra.\nThe bill is raised monthly and is payable within 7 days.\nRates change when the government revises the minimum wages.',foot:'This is a system generated quotation.'};
const qtSet=()=>({...QT0,...Object.fromEntries(Object.entries(SLQT).filter(([,v])=>v!==''&&v!=null))});
/* one number per client (the versions are V1, V2 …); the server tells the highest number used, so two field officers never get the same one */
function qNo(l){if(l.no)return l.no;let mx=0;try{mx=+NO_FLOOR['QTN-']||0}catch(e){}SLEAD.forEach(z=>{const m=/^QTN-(\d+)$/.exec(z.no||'');if(m)mx=Math.max(mx,+m[1])});l.no='QTN-'+String(mx+1).padStart(4,'0');try{NO_FLOOR['QTN-']=mx+1}catch(e){}return l.no}
function inWords(n){n=Math.round(+n||0);if(!n)return 'Zero';const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:''), three=x=>(x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?two(x%100):'');
  const out=[];[[1e7,'Crore'],[1e5,'Lakh'],[1e3,'Thousand']].forEach(([d,w])=>{if(n>=d){const k=Math.floor(n/d);out.push((k>=100?three(k):two(k))+' '+w);n%=d}});if(n)out.push(three(n));return out.join(' ')}
const qPdfOk=x=>!!x&&qOk(x);
const orgName=()=>{try{return ORGS.org||''}catch(e){return ''}};
function qDoc(l,x,draft){const T=qtSet(), R=l.req||{tot:qGuards(l),m:l.m,f:l.f,sh:l.sh}, tot=+R.tot||qGuards(l), rate=+x.rate||0, gst=x.gst!==false, base=tot*rate, g=gst?base*.18:0, d=x.apd||qInfo(x).at||x.d, f=qInfo(x), fo=empOf(x.by)||empOf(l.fo)||{}, ex=e=>esc(e==null?'':String(e));
  const sh=[(R.sh||l.sh||8)+' h',(+R.day||+R.night)?[(+R.day?L('day','दिन')+' '+R.day:''),(+R.night?L('night','रात')+' '+R.night:'')].filter(Boolean).join(', '):''].filter(Boolean).join(' · ');
  const m=+R.m||0, fe=+R.f||0, rows=m+fe===tot&&(m||fe)?[[L('Security guard (male)','सिक्योरिटी गार्ड (पुरुष)'),m],[L('Lady security guard','महिला सिक्योरिटी गार्ड'),fe]].filter(r=>r[1]):[[L('Security guard','सिक्योरिटी गार्ड'),tot]];
  const td='border:1px solid #cfdcdc;padding:6px 8px', r_=td+';text-align:right';
  let head='';try{head=ltHeadHTML()}catch(e){head=`<div style="font-size:20px;font-weight:700">${ex(orgName())}</div>`}
  const terms=String(T.terms||'').split('\n').map(z=>z.trim()).filter(Boolean);
  return `${draft?`<div style="background:#fff4e6;color:#7a3e00;border:1px solid #e9b98a;padding:5px 10px;border-radius:4px;margin-bottom:10px;font-weight:700">DRAFT · ${L('approval pending, not for the client','अप्रूवल बाकी, क्लाइंट के लिए नहीं')}</div><div style="position:absolute;left:0;right:0;top:38%;text-align:center;font-size:110px;font-weight:800;color:rgba(224,122,31,.12);transform:rotate(-20deg);pointer-events:none">DRAFT</div>`:''}${head}
  <div style="display:flex;justify-content:space-between;gap:10px;margin-top:14px"><span><b>${L('Quotation No','कोटेशन नंबर')}:</b> ${ex(qNo(l))} · V${x.v}</span><span><b>${L('Date','तारीख़')}:</b> ${fd(d)} · <b>${L('Valid till','कब तक मान्य')}:</b> ${fd(ad(d,+T.days||30))}</span></div>
  <div style="margin-top:12px"><b>${L('To','प्रति')},</b><br>${ex(l.co)}${l.addr?'<br>'+ex(l.addr)+(l.pin?' '+ex(l.pin):''):l.area?'<br>'+ex(l.area):''}${l.gst?'<br>GSTIN '+ex(l.gst):''}${l.rep||l.mob?`<br><b>${L('Kind attn','ध्यान दें')}:</b> ${ex([l.rep,l.desig,l.mob].filter(Boolean).join(' · '))}`:''}</div>
  <p style="margin:12px 0 6px"><b>${L('Subject','विषय')}:</b> ${L('Quotation for security services at','सिक्योरिटी सेवा का कोटेशन')} ${ex(l.area||l.co)}</p>
  <p style="margin:0 0 10px">${ex(T.intro)}</p>
  <table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#eef4f3"><th style="${td}">#</th><th style="${td};text-align:left">${L('Service','सेवा')}</th><th style="${r_}">${L('Guards','गार्ड')}</th><th style="${td};text-align:left">${L('Shift','शिफ़्ट')}</th><th style="${r_}">${L('Rate / guard / month','रेट / गार्ड / माह')}</th><th style="${r_}">${L('Amount / month','राशि / माह')}</th></tr></thead><tbody>
   ${rows.map((r,i)=>`<tr><td style="${td}">${i+1}</td><td style="${td}">${ex(r[0])}</td><td style="${r_}">${r[1]}</td><td style="${td}">${ex(sh)}</td><td style="${r_}">${rs(rate)}</td><td style="${r_}">${rs(r[1]*rate)}</td></tr>`).join('')}
   <tr><td colspan="5" style="${r_}">${L('Total before GST','GST से पहले कुल')} (${tot} ${L('guards','गार्ड')})</td><td style="${r_}">${rs(base)}</td></tr>
   ${gst?`<tr><td colspan="5" style="${r_}">GST 18%</td><td style="${r_}">${rs(g)}</td></tr>`:''}
   <tr><td colspan="5" style="${r_}"><b>${L('Total per month','प्रति माह कुल')}${gst?'':' ('+L('GST extra if applicable','GST लागू हो तो अलग')+')'}</b></td><td style="${r_}"><b>${rs(base+g)}</b></td></tr></tbody></table>
  <div style="font-size:12px;margin-top:4px"><i>${L('Rupees','रुपये')} ${inWords(base+g)} ${L('only per month','मात्र प्रति माह')}</i></div>
  ${terms.length?`<div style="margin-top:12px"><b>${L('Terms','शर्तें')}</b><ol style="margin:4px 0 0 18px;padding:0;font-size:12px">${terms.map(z=>`<li>${ex(z)}</li>`).join('')}</ol></div>`:''}
  <div style="display:flex;justify-content:space-between;gap:16px;margin-top:22px;font-size:12px"><div><b>${L('Prepared by','तैयार किया')}</b><br>${ex(fo.name||enm(l.fo))}${fo.desig?', '+ex((()=>{try{return nm('desigs',fo.desig)}catch(e){return ''}})()):''}${fo.mobile?'<br>'+ex(fo.mobile):''}</div>
   <div style="text-align:right"><b>${L('For','की ओर से')} ${ex(orgName())}</b><br><br>${L('Authorised signatory','अधिकृत हस्ताक्षरकर्ता')}${draft?`<br><span style="color:#444">${L('Approved by','मंज़ूर किया')}: <i>${L('pending','बाकी')}</i></span>`:f.by||x.apBy?`<br><span style="color:#444">${L('Digitally approved by','डिजिटल रूप से मंज़ूर')} ${ex(f.by||x.apBy)}</span>`:''}</div></div>
  <div style="margin-top:16px;border-top:1px solid #bbb;padding-top:5px;font-size:10.5px;color:#555;text-align:center">${ex(T.foot||'')}</div>`}
const qPage=(l,x,draft)=>'<!doctype html><html><head><meta charset="utf-8"><title>'+esc(qNo(l)+' V'+x.v)+'</title></head><body style="margin:0;background:#fff"><div id="q" style="position:relative;width:794px;max-width:100%;margin:0 auto;box-sizing:border-box;padding:48px 52px;background:#fff;color:#000;font:13px/1.55 Arial,sans-serif">'+qDoc(l,x,draft)+'</div></body></html>';
const qLoad=src=>new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=()=>no(new Error('load'));document.head.appendChild(sc)});
async function qPdf(l,x,draft){if(!draft&&!qPdfOk(x))return toast(L('The PDF is made after approval','PDF अप्रूवल के बाद बनता है'));
  try{if(!window.html2canvas)await qLoad('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');if(!(window.jspdf&&window.jspdf.jsPDF))await qLoad('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}
  catch(e){return toast(L('PDF tools could not load. Check the internet and try again.','PDF के औज़ार लोड नहीं हुए। इंटरनेट देखें और फिर कोशिश करें।'))}
  /* drawn in a frame of its own: the app's styles (newer colour functions) would stop the PDF tool */
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;left:-10000px;top:0;width:794px;height:1200px;border:0';document.body.appendChild(fr);const d=fr;
  try{const doc=fr.contentDocument;doc.open();doc.write(qPage(l,x,draft));doc.close();
    await new Promise(r=>setTimeout(r,60));const el=doc.getElementById('q');
    const cv=await html2canvas(el,{scale:2,backgroundColor:'#fff',windowWidth:794}), pdf=new window.jspdf.jsPDF('p','pt','a4'), pw=pdf.internal.pageSize.getWidth(), ph=pdf.internal.pageSize.getHeight(), ih=cv.height*pw/cv.width, img=cv.toDataURL('image/jpeg',.92);
    pdf.addImage(img,'JPEG',0,0,pw,ih);for(let off=ph;off<ih-4;off+=ph){pdf.addPage();pdf.addImage(img,'JPEG',0,-off,pw,ih)}
    pdf.save(`${draft?'DRAFT-':''}${qNo(l)}-V${x.v}-${String(l.co||'').replace(/[^A-Za-z0-9]+/g,'-').slice(0,40)}.pdf`);audit('New Clients','Quotation PDF',l.co,qNo(l)+' V'+x.v);toast(L('PDF downloaded','PDF डाउनलोड हुआ'))}
  catch(e){console.warn('quotation pdf',e);toast(L('The PDF could not be made','PDF नहीं बन पाया'))}finally{d.remove()}}
/* Core Setting › New Clients setup › Quotation terms */
window.slQSetTab=function(){const T=qtSet(), E=(()=>{try{return isHR()||can('settings','E')}catch(e){return isHR()}})(), dis=E?'':'disabled';
  return `<p style="color:var(--muted);font-size:13px;margin:6px 0 12px">${L('These go on every quotation PDF of New Clients. The letterhead (company name, address, GSTIN) is the same one as the letters.','ये नए क्लाइंट के हर कोटेशन PDF पर जाते हैं। लेटरहेड (कंपनी का नाम, पता, GSTIN) वही है जो पत्रों पर है।')}</p>
  <form id="slQtF" class="card"><div class="fgrid"><div><label>${L('Valid for (days)','कितने दिन मान्य')}</label><input class="inp" type="number" min="1" max="365" name="days" value="${+T.days||30}" ${dis}></div></div>
   <label>${L('Opening line','शुरुआती लाइन')}</label><textarea class="inp" name="intro" rows="2" maxlength="400" ${dis}>${esc(T.intro)}</textarea>
   <label>${L('Terms (one per line)','शर्तें (हर लाइन में एक)')}</label><textarea class="inp" name="terms" rows="7" maxlength="3000" ${dis}>${esc(T.terms)}</textarea>
   <label>${L('Footer line','फ़ुटर लाइन')}</label><input class="inp" name="foot" maxlength="200" value="${esc(T.foot)}" ${dis}>
   ${E?`<div class="acts" style="justify-content:flex-start;margin-top:12px"><button type="button" class="btn btn-p" data-slqtsave>${L('Save','सेव करें')}</button><button type="button" class="btn btn-o" data-slqtdef>${L('Back to the default text','डिफ़ॉल्ट टेक्स्ट पर वापस')}</button></div>`:''}</form>`};
document.addEventListener('click',ev=>{const sv=ev.target.closest('[data-slqtsave],[data-slqtdef]');if(!sv)return;const F=document.getElementById('slQtF');if(!F)return;
  if(sv.matches('[data-slqtdef]')){Object.keys(SLQT).forEach(k=>delete SLQT[k]);toast(L('Default text back','डिफ़ॉल्ट टेक्स्ट वापस'));render();return}
  const v=Object.fromEntries(new FormData(F)), days=Math.min(365,Math.max(1,Math.round(+v.days||30)));const old=JSON.stringify(SLQT);
  Object.keys(SLQT).forEach(k=>delete SLQT[k]);Object.assign(SLQT,{days,intro:(v.intro||'').trim(),terms:(v.terms||'').trim(),foot:(v.foot||'').trim()});
  try{audit('New Clients','Quotation terms','',old+' → '+JSON.stringify(SLQT))}catch(e){}toast(L('Saved','सेव हो गया'));render()});
try{if(!CONFIG.includes('SLQT'))CONFIG.push('SLQT')}catch(e){}
try{SGR.push({id:'slset',en:'New Clients setup',hi:'नए क्लाइंट सेटअप',tabs:['slqset']});NEWT.slqset=['Quotation terms','कोटेशन की शर्तें'];
  const _st=settingsTabOn;settingsTabOn=function(k){return k==='slqset'?modOn('sales')&&_st.apply(this,arguments):_st.apply(this,arguments)}}catch(e){console.warn('sales settings',e)}
/* ---------- quotations: every quotation made, in one place ---------- */
const qTot=(n,rate,gst)=>{const b=n*rate;return `${n} × ${rs(rate)} = <b>${rs(b)}</b>${gst?` + GST ${rs(b*.18)} = <b>${rs(b*1.18)}</b>`:''}`};
const qGuards=l=>l.req?+l.req.tot||0:((+l.m||0)+(+l.f||0))||1;
const qMonth=(l,x)=>qGuards(l)*(+x.rate||0)*(x.gst!==false?1.18:1);
const qSt=l=>{if(l.stg==='lost')return 'lost';if(l.ag||l.sent||l.stg==='won')return 'fin';const a=qAp(lastQ(l));return a==='pend'?'pend':a==='no'?'rej':(l.q||[]).length>1?'neg':'wait'};
const QST=()=>[['all',L('All quotations','सारे कोटेशन')],['pend',L('Approval pending','अप्रूवल बाक़ी')],['wait',L('Waiting for reply','जवाब का इंतज़ार')],['neg',L('Negotiation (V2+)','नेगोशिएशन (V2+)')],['rej',L('Rejected','अस्वीकृत')],['fin',L('Final','फ़ाइनल')],['lost',stgName('lost')]];
const qRange=()=>(SL.qper||'all')==='all'?null:perRange(SL.qper,SL.qpf,SL.qpt);
/* clients with a quotation, after period, branch and field officer; not the status box */
function qLeads(){const r=qRange();return listOf().filter(l=>(l.q||[]).length&&(!isHR()||!SL.br||String(l.br)===SL.br)&&(!r||l.q.some(x=>x.d>=r[0]&&x.d<=r[1])))
  .sort((a,b)=>(lastQ(a).d||'')<(lastQ(b).d||'')?1:(lastQ(a).d||'')>(lastQ(b).d||'')?-1:b.id-a.id)}
const qWait=l=>{if(!['wait','neg'].includes(qSt(l)))return null;const x=lastQ(l);return days(x.apd||qInfo(x).at||x.d,T0())};
const qStPill=l=>{const k=qSt(l);return k==='pend'?`<span class="pill p-warn">${L('Approval pending','अप्रूवल बाक़ी')}</span>${qInfo(lastQ(l)).who?`<small style="display:block;color:var(--muted)">${esc(qInfo(lastQ(l)).who)}</small>`:''}`:k==='rej'?`<span class="pill p-bad">${L('Rejected','अस्वीकृत')}</span>${lastQ(l).apc||qInfo(lastQ(l)).why?`<small style="display:block;color:var(--muted)">${esc(qInfo(lastQ(l)).why||lastQ(l).apc)}</small>`:''}`:k==='wait'?`<span class="pill p-warn">${L('Waiting for reply','जवाब का इंतज़ार')}</span>`:k==='neg'?`<span class="pill p-teal">${L('Negotiation','नेगोशिएशन')}</span>`:k==='fin'?`<span class="pill p-ok">${l.sent?L('Active Client ✓','एक्टिव क्लाइंट ✓'):L('Final ✓','फ़ाइनल ✓')}</span>`:`<span class="pill sl-m">${esc(stgName('lost'))}</span>${l.lostWhy?`<small style="display:block;color:var(--muted)">${esc(l.lostWhy)}</small>`:''}`};
function qtHTML(){const all=qLeads(), qs=QST().some(x=>x[0]===SL.qs)?SL.qs:'all', xs=all.filter(l=>qs==='all'||qSt(l)===qs), r=qRange(), qq=(SL.qq||'').trim().toLowerCase();
  const opn=all.filter(l=>['wait','neg'].includes(qSt(l))), val=opn.reduce((a,l)=>a+qMonth(l,lastQ(l)),0), gds=opn.reduce((a,l)=>a+qGuards(l),0);
  const brs=isHR()?[...new Set(SLEAD.map(l=>String(l.br)))]:[];
  const per=[['month',L('This month','इस महीने')],['prev',L('Last month','पिछला महीना')],['all',L('All','सब')],['custom',L('Dates','तारीख़')]];
  const k=(key,lab)=>`<div class="card slk pc-k sltk ${qs===key?'on':''}" data-slqs="${key}" role="button" tabindex="0"><small>${lab}</small><b>${key==='all'?all.length:all.filter(l=>qSt(l)===key).length}</b><span class="slgo">${L('See list','लिस्ट देखें')} ›</span></div>`;
  const row=l=>{const w=qWait(l), q=lastQ(l), txt=[l.co,l.area,enm(l.fo),brName(l.br)].join(' ').toLowerCase();
    return `<tr data-slopen="${l.id}" data-q="${esc(txt)}" style="cursor:pointer"${qq&&!txt.includes(qq)?' hidden':''}><td class="slnw">${fd(q.d)}</td><td><b style="color:var(--teal)">${esc(l.co)}</b><small style="display:block;color:var(--muted)">${esc(l.area||'')}</small></td>${isMgr()?`<td>${esc(enm(l.fo))}</td>`:''}<td>${esc(brName(l.br))}</td><td style="text-align:right">${qGuards(l)}</td>
    <td>${l.q.map(x=>`<span class="slnw"><b>V${x.v}</b> ${rs(x.rate)}</span>`).join(' → ')}</td><td style="text-align:right" class="slnw">${rs(q.rate)}${q.gst===false?`<small style="display:block;color:var(--muted)">${L('without GST','बिना GST')}</small>`:''}</td><td style="text-align:right" class="slnw">${rs(qMonth(l,q))}</td><td>${qStPill(l)}</td><td class="slnw">${w==null?'—':w>7?`<span class="pill p-bad">${w} ${L('days','दिन')}</span>`:w+' '+L('days','दिन')}</td><td>${(()=>{const p=l.q.slice().reverse().find(qPdfOk);return p?`<button type="button" class="btn btn-o btn-s" data-slqpdf="${l.id}:${p.v}" title="V${p.v}">⬇ PDF</button>`:''})()}</td></tr>`};
  return `<div class="tools"><div class="slchips">${per.map(([p,s])=>`<button class="slchip ${(SL.qper||'all')===p?'on':''}" data-slqper="${p}">${s}</button>`).join('')}</div>
   ${SL.qper==='custom'?`<input class="inp" type="date" data-slqpf value="${esc(SL.qpf||r[0])}" style="width:auto"><span>–</span><input class="inp" type="date" data-slqpt value="${esc(SL.qpt||r[1])}" style="width:auto">`:r?`<small style="color:var(--muted)">${fd(r[0])} – ${fd(r[1])}</small>`:''}
   ${isHR()?`<select class="inp" id="slBr" style="max-width:200px"><option value="">${L('All branches','सभी ब्रांच')}</option>${brs.map(x=>`<option value="${esc(x)}" ${SL.br===x?'selected':''}>${esc(brName(x))}</option>`).join('')}</select>`:''}${foPick()}
   <input class="inp" data-slqq placeholder="${L('Search company, area, name','कंपनी, एरिया, नाम से खोजें')}" value="${esc(SL.qq||'')}" style="flex:1;min-width:11em;max-width:20em"><button class="btn btn-o btn-s" data-slxl="quotes">⬇ Excel</button></div>
  <div class="slks">${QST().map(([key,lab])=>k(key,lab)).join('')}<div class="card slk slqv"><small>${L('Open quotations: value / month','खुले कोटेशन: वैल्यू / माह')}</small><b>${rs(val)}</b><small>${opn.length} ${L('clients','क्लाइंट')} · ${gds} ${L('guards','गार्ड')}</small></div></div>
  <div class="card" id="slQt" style="padding:12px 14px"><h3 style="margin:0 0 8px">${esc((QST().find(x=>x[0]===qs)||[])[1]||'')} · ${xs.length}</h3>
   <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${L('Latest date','आख़िरी तारीख़')}</th><th>${L('Company','कंपनी')}</th>${isMgr()?`<th>${L('Field officer','फ़ील्ड ऑफ़िसर')}</th>`:''}<th>${L('Branch','ब्रांच')}</th><th style="text-align:right">${L('Guards','गार्ड')}</th><th>${L('Versions','वर्ज़न')}</th><th style="text-align:right">${L('Rate now / guard','अभी रेट / गार्ड')}</th><th style="text-align:right">${L('Month with GST','महीना GST सहित')}</th><th>${L('Status','स्टेटस')}</th><th>${L('Waiting','इंतज़ार')}</th><th></th></tr></thead>
   <tbody>${xs.map(row).join('')||`<tr><td colspan="11" class="slempty">${L('No quotation here','यहाँ कोई कोटेशन नहीं')}</td></tr>`}</tbody></table></div></div>
  <small class="slnote">${L('One line per client with all its versions. A version goes to the client only after approval. "Waiting" is the days since the latest version was approved; it turns red after 7 days. Click a company to open it.','हर क्लाइंट की एक लाइन, उसके सारे वर्ज़न के साथ। वर्ज़न अप्रूवल के बाद ही क्लाइंट को जाता है। "इंतज़ार" आख़िरी वर्ज़न के अप्रूवल से अब तक के दिन हैं; 7 दिन के बाद लाल हो जाता है। कंपनी पर क्लिक करें तो वो खुलेगी।')}</small>`}
/* ---------- one client ---------- */
const cRemOf=ce=>{const m=/^(\d{4})-(\d{2})/.exec(ce||'');if(!m)return '';const y=+m[1], mo=+m[2];return mo===1?`${y-1}-12-01`:`${y}-${String(mo-1).padStart(2,'0')}-01`};
function pathHTML(l){const q=(l.q||[]).length, steps=[[L('Visit','विज़िट'),1],[L('Follow-up','फ़ॉलो-अप'),visits(l).length>1],[stgName('int'),['int','quo','neg','won'].includes(l.stg)||!!l.ag||!!q],[L('Quotation','कोटेशन')+(q?' V'+q:''),!!q],[L('Final','फ़ाइनल'),l.ag==='signed'],[L('Deployment date','डिप्लॉयमेंट तारीख़'),!!l.dep],[L('Active Client','एक्टिव क्लाइंट'),!!l.sent]];
  /* the bold step is the one the client is in now; the ones before it that happened get a tick */
  let cur=0;steps.forEach((x,i)=>{if(x[1])cur=i});
  return `<div class="slpath${l.stg==='lost'?' lost':''}">${steps.map(([x,d],i)=>`<span class="${i<cur&&d?'done':i===cur?'now':''}">${esc(x)}${i<cur&&d?' ✓':''}</span>`).join('')}</div>`}
/* the life of a client at a glance, for a manager who asks the field officer about it */
function bioHTML(l){const v=visits(l), mv=(l.log||[]).filter(x=>x.kind==='move').length, far=v.filter(x=>x.far).length, lastV=v.length?v[v.length-1].d:'', since=lastV?days(lastV,T0()):null, od=open_(l)&&l.next&&l.next<T0()?days(l.next,T0()):0;
  const k=(a,b,bad)=>`<div class="${bad?'bad':''}">${a}<b>${b}</b></div>`;
  return `<div class="slbio">${k(L('Visits','कुल विज़िट'),v.length)}${k(L('First visit','पहली विज़िट'),fd(l.at))}${k(L('Last visit','आख़िरी विज़िट'),fd(lastV))}${k(L('Days since a visit','दिन से विज़िट नहीं'),since==null?'—':since,open_(l)&&since>15)}${k(L('Date moved','तारीख़ बढ़ी'),mv+'×',mv>2)}${k(L('Far from client','क्लाइंट से दूर'),far,far>0)}${k(L('Overdue','ओवरड्यू'),od?od+' '+L('days','दिन'):'—',od>0)}${l.q&&l.q.length?k(L('Quotations','कोटेशन'),l.q.length+' · '+rs(lastQ(l).rate)):''}</div>`}
function leadHTML(){const l=leadOf(SL.lid);if(!l||!seeLead(l)){SL.lid=null;SL.mode=null;return tabsHTML()}
  if(SL.mode==='fuv'&&canEdit(l)&&open_(l))return fuvHTML(l);
  const E=canEdit(l), r=l.req||{tot:(l.m+l.f)||1,m:l.m,f:l.f,day:+l.day||0,night:+l.night||0,sh:l.sh}, q=lastQ(l), rate=SL.rate!=null?SL.rate:(q?q.rate:0), gst=SL.gst!=null?SL.gst:(q?q.gst!==false:true), base=r.tot*rate, sv=stView(l), apCol=(l.q||[]).some(x=>x.inst||x.ap), pend=qAp(lastQ(l))==='pend', pi=pend?qInfo(lastQ(l)):null,
   pendBox=pend?`<div style="background:var(--bg);border-radius:8px;padding:9px 11px;margin-top:8px;font-size:13px"><b>V${lastQ(l).v} ${L('is with','किसके पास')}:</b> ${esc(pi.who||'—')}${pi.since?' · '+L('since','से')+' '+fd(pi.since):''}<div class="slchips" style="margin-top:6px">${(pi.steps||[]).map((z,k)=>`<span class="pill ${z.decision==='Approved'?'p-ok':k===pi.cur?'p-warn':''}">${k+1} ${esc(stepNm(z))}${z.decision==='Approved'?' ✓':k===pi.cur?' ⏳':''}</span>`).join('')}</div></div>`:'';
  const kv=(a,b,miss)=>`<div class="${miss?'miss':''}">${a}<b>${miss?L('Missing, fill it','नहीं है, भरें'):esc(b)}</b></div>`;
  const cur=l.cur==='agency'?(l.agency||L('Agency','एजेंसी'))+(l.curRate?' · '+rs(l.curRate):'')+(l.curN?' · '+l.curN+' '+L('guards','गार्ड'):''):l.cur==='inhouse'?L('Own guards','अपने गार्ड'):L('None','नहीं');
  const need=[(+l.m||0)&&l.m+' M',(+l.f||0)&&l.f+' F',(+l.sup||0)&&l.sup+' '+L('supervisor','सुपरवाइज़र'),(+l.gun||0)&&l.gun+' '+L('gunman','गनमैन')].filter(Boolean).join(' · ')||'—';
  return `<button class="btn btn-o btn-s" data-slback style="margin-bottom:10px">← ${isMgr()?L('Clients','क्लाइंट'):L('My Clients','मेरे क्लाइंट')}</button>
  <div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h1 style="margin:0;font-size:22px">${esc(l.co)}</h1><small style="color:var(--muted)">${esc([nmOf(TYP,l.typ),l.area,brName(l.br)].filter(Boolean).join(' · '))} · ${L('Field officer','फ़ील्ड ऑफ़िसर')}: ${esc(enm(l.fo))}${l.asg&&l.asg.from&&+l.asg.from!==+l.fo?' · '+L('earlier','पहले')+': '+esc(enm(l.asg.from)):''}${canAsg()&&asgOk(l)?` <button class="btn btn-o btn-s" data-slasg="${l.id}" style="margin-left:6px">${L('Change field officer','फ़ील्ड ऑफ़िसर बदलें')}</button>`:''}${mgrsOf(l.fo).length?' · '+L('Manager','मैनेजर')+': '+esc(mgrsOf(l.fo).map(enm).filter(Boolean).join(', ')):''}</small></div><div>${l.temp&&open_(l)?`<span class="pill ${l.temp==='hot'?'p-bad':l.temp==='warm'?'p-warn':'sl-m'}">${esc(nmOf(TEMP,l.temp))}</span> `:''}<span class="pill ${sv[1]}">${esc(sv[0])}</span></div></div>
   ${pathHTML(l)}${bioHTML(l)}
   ${E&&open_(l)?`<div class="tools" style="margin:0"><button class="btn btn-p" data-slfuv="${l.id}">${L('Start follow-up visit','फ़ॉलो-अप विज़िट शुरू करें')}</button>${l.next?`<button class="btn btn-o" data-slmv="${l.id}">${L('Move date','तारीख़ बढ़ाएँ')} (${fd(l.next)})</button>`:''}</div>`:''}</div>
  <div class="slg"><div style="min-width:0">
   <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">${L('Details for the quotation','कोटेशन के लिए डिटेल')}</h3>${E?`<button class="btn btn-o btn-s" data-sledit>${L('Change details','डिटेल बदलें')}</button>`:''}</div><small style="color:var(--muted)">${L('Filled from the visit. What is missing is in red.','विज़िट से भरी हुई। जो कम है वो लाल में।')}</small>
    <div class="slkv">${kv('GSTIN',l.gst,!l.gst)}${kv(L('Billing address','बिलिंग पता'),[l.addr,l.pin].filter(Boolean).join(' '),!l.addr)}${kv(L('Talking to','बात किससे'),[l.rep,l.desig,l.mob].filter(Boolean).join(' · '),!l.rep&&!l.mob)}${kv(L('Decision maker','फ़ैसला कौन लेगा'),[l.dm,l.dmDes,l.dmMob].filter(Boolean).join(' · ')||L('Same person','वही'))}${kv(L('HR / accounts number','HR / अकाउंट्स नंबर'),l.hrNo,!l.hrNo)}${l.email?kv(L('Email','ईमेल'),l.email):''}
     ${kv(L('They need','उन्हें चाहिए'),need+' · '+(l.sh||8)+' h'+((+l.day||+l.night)?' · '+L('day','दिन')+' '+(+l.day||0)+', '+L('night','रात')+' '+(+l.night||0):'')+(l.from?' · '+L('from','से')+' '+fm(l.from):''))}${kv(L('Security now','अभी सिक्योरिटी'),cur)}${l.cEnd?kv(L('Agency contract ends','एजेंसी कॉन्ट्रैक्ट ख़त्म'),fm(l.cEnd)+' · '+L('reminder','याद')+' '+fd(cRemOf(l.cEnd))):''}${l.issue?kv(L('Problem now','अभी दिक़्क़त'),l.issue):''}${kv(L('Client location','क्लाइंट लोकेशन'),l.loc?`${l.loc.lat}, ${l.loc.lng}`:'',!l.loc)}${l.src?kv(L('How it came','कैसे मिली'),nmOf(SRC,l.src)):''}</div>
    ${l.loc?`<small>${mapA(l.loc)}</small>`:''}</div>
   ${l.stg==='fu'&&E?`<div class="card"><b>${L('Is the company interested?','क्या कंपनी इंटरेस्टेड है?')}</b> <button class="btn btn-p btn-s" data-slint>${L('Mark interested','इंटरेस्टेड मार्क करें')}</button></div>`:''}
   ${l.stg!=='fu'&&l.stg!=='lost'?`<form class="card" id="slReq"><h3 style="margin:0 0 6px">${L('Requirement','ज़रूरत')}</h3><div class="fgrid">${[['tot',L('Total guards','कुल गार्ड')],['m',L('Male','मेल')],['f',L('Female','फ़ीमेल')],['day',L('Day','डे')],['night',L('Night','नाइट')]].map(([k,lab])=>`<div><label>${lab}</label><input class="inp" type="number" min="0" name="${k}" value="${+r[k]||0}" ${E&&l.stg!=='won'?'':'disabled'}></div>`).join('')}<div><label>${L('Shift','शिफ़्ट')}</label><select class="inp" name="sh" ${E&&l.stg!=='won'?'':'disabled'}><option value="8" ${r.sh==12?'':'selected'}>8 ${L('hours','घंटे')}</option><option value="12" ${r.sh==12?'selected':''}>12 ${L('hours','घंटे')}</option></select></div></div>${E&&l.stg!=='won'?`<div class="acts"><button class="btn btn-o btn-s">${L('Save requirement','ज़रूरत सेव करें')}</button></div>`:''}</form>
   <div class="card tw"><h3 style="margin:0 0 6px">${L('Quotation','कोटेशन')}</h3>${(l.q||[]).length?`<table class="tbl"><thead><tr><th>${L('Version','वर्ज़न')}</th><th>${L('Date','तारीख़')}</th><th style="text-align:right">${L('Rate / guard','रेट / गार्ड')}</th><th style="text-align:right">${L('Month with GST','महीना GST सहित')}</th>${apCol?`<th>${L('Approval','अप्रूवल')}</th>`:''}<th></th></tr></thead><tbody>${l.q.map((x,i)=>`<tr><td>V${x.v}${i===l.q.length-1?` <span class="pill p-teal">${l.ag?L('Final','फ़ाइनल'):L('Latest','लेटेस्ट')}</span>`:''}</td><td>${fd(x.d)}</td><td style="text-align:right">${rs(x.rate)}</td><td style="text-align:right">${rs(r.tot*x.rate*(x.gst!==false?1.18:1))}</td>${apCol?`<td>${qApPill(x)}</td>`:''}<td class="slnw">${qPdfOk(x)?`<button type="button" class="btn ${i===l.q.length-1?'btn-p':'btn-o'} btn-s" data-slqpdf="${l.id}:${x.v}">⬇ PDF</button>`:`<small style="color:var(--muted)">${qAp(x)==='pend'?L('PDF after approval','PDF अप्रूवल के बाद'):''}</small>`}</td></tr>`).join('')}</tbody></table>${pendBox}`:`<small style="color:var(--muted)">${L('No quotation yet','अभी कोई कोटेशन नहीं')}</small>`}
    ${E&&!l.ag?`${!l.gst||!l.addr?`<p class="pill p-warn" style="display:block;white-space:normal;margin:8px 0 0">${L('GSTIN or the billing address is missing. Fill it with "Change details" before the final quotation.','GSTIN या बिलिंग पता नहीं है। फ़ाइनल कोटेशन से पहले "डिटेल बदलें" से भरें।')}</p>`:''}<div class="tools" style="background:var(--bg);border-radius:8px;padding:10px;margin-top:10px;align-items:flex-end"><label style="margin:0">${L('Rate / guard / month','रेट / गार्ड / माह')}<input class="inp" type="number" min="0" id="slRate" value="${rate}" style="width:9em"></label><label style="margin:0">GST<select class="inp" id="slGst"><option value="1" ${gst?'selected':''}>18%</option><option value="0" ${gst?'':'selected'}>${L('Without GST','बिना GST')}</option></select></label><span style="font-size:13px" id="slQtot" data-tot="${r.tot}">${qTot(r.tot,rate,gst)}</span></div>
    ${pend?'':`<div class="tools" style="margin-top:10px"><button class="btn btn-o" data-slqnew>${(l.q||[]).length?L('New version (negotiation)','नया वर्ज़न (नेगोशिएशन)'):L('Make quotation','कोटेशन बनाएँ')}</button>${(l.q||[]).length?`<button class="btn btn-p" data-slqok ${pend||!qOk(lastQ(l))?'disabled':''}>${L('Client agreed: make final','क्लाइंट मान गया: फ़ाइनल करें')}</button>`:''}</div>`}
    <small style="color:var(--muted)">${pend?L('Waiting for approval of V'+lastQ(l).v+'. You can make a new version after the decision.','V'+lastQ(l).v+' के अप्रूवल का इंतज़ार। फ़ैसले के बाद नया वर्ज़न बना सकते हैं।'):qAp(lastQ(l))==='no'?L('Rejected: make a new version. It goes for approval again.','अस्वीकृत: नया वर्ज़न बनाएँ। वो फिर अप्रूवल में जाएगा।'):lastQ(l)&&qOk(lastQ(l))?L('Send the PDF to the client. If the client asks for a lower rate, make a new version. When the client agrees to V'+lastQ(l).v+', press “Client agreed: make final”: then the agreement is made.','PDF क्लाइंट को भेजें। क्लाइंट कम रेट माँगे तो नया वर्ज़न बनाएँ। क्लाइंट V'+lastQ(l).v+' पर मान जाए तो “क्लाइंट मान गया: फ़ाइनल करें” दबाएँ: फिर एग्रीमेंट बनेगा।'):qWf()?L('A new version goes for approval before it goes to the client.','नया वर्ज़न क्लाइंट को जाने से पहले अप्रूवल में जाता है।'):''}</small>`:''}</div>
   <div class="card"><h3 style="margin:0 0 6px">${L('Agreement and deployment','एग्रीमेंट और डिप्लॉयमेंट')}</h3>${!l.ag?`<small style="color:var(--muted)">${L('After the final quotation the agreement is made here.','फ़ाइनल कोटेशन के बाद एग्रीमेंट यहाँ से बनेगा।')}</small>`
    :l.ag==='made'?`<div class="tools"><button class="btn btn-o" data-slagr>${L('Open the agreement','एग्रीमेंट खोलें')}</button>${E?`<button class="btn btn-p" data-slsign>${L('Agreement signed','एग्रीमेंट साइन हो गया')}</button>`:''}</div>`
    :`<p class="pill p-ok" style="display:block;white-space:normal">${L('Agreement signed. The client is won.','एग्रीमेंट साइन। क्लाइंट जीत लिया।')}</p><div class="tools"><button class="btn btn-o" data-slagr>${L('Open the agreement','एग्रीमेंट खोलें')}</button>${l.sent?`<span>${L('Deployment','डिप्लॉयमेंट')}: <b>${fd(l.dep)}</b></span><button class="btn btn-o" data-slgocl="${l.sent}">${L('Open in Active Clients →','एक्टिव क्लाइंट में खोलें →')}</button>`:E&&typeof clAddClient==='function'?`<label style="margin:0">${L('Deployment date','डिप्लॉयमेंट तारीख़')} *<input class="inp" type="date" id="slDep" value="${esc(l.dep||'')}" style="width:auto"></label><button class="btn btn-p" data-slsend>${L('Send to Active Clients →','एक्टिव क्लाइंट में भेजें →')}</button>`:''}</div>${l.sent?'':`<small style="color:var(--muted)">${L('The client goes to the Active Clients of the same field officer: the requirement becomes the strength, the final rate the billing rate and the deployment date the start. There the field officer maps the guards.','क्लाइंट इसी फ़ील्ड ऑफ़िसर की एक्टिव क्लाइंट में जाएगा: ज़रूरत स्वीकृत संख्या, फ़ाइनल रेट बिलिंग रेट और डिप्लॉयमेंट तारीख़ शुरुआत बनेगी। वहाँ फ़ील्ड ऑफ़िसर गार्ड मैप करेगा।')}</small>`}`}</div>`:''}
   ${E&&open_(l)?`<div class="card"><button class="btn btn-o btn-d btn-s" data-sllost>${L('Mark not interested','इंटरेस्टेड नहीं मार्क करें')}</button></div>`:''}
   ${E&&l.stg==='lost'?`<div class="card"><small style="color:var(--muted)">${esc(l.lostWhy||'')}</small><br><button class="btn btn-p btn-s" data-slreopen>${L('Open again','दोबारा खोलें')}</button></div>`:''}
  </div><div class="card" style="min-width:0"><h3 style="margin:0 0 10px">${L('Visit record','विज़िट का रिकॉर्ड')} <small style="color:var(--muted);font-weight:400;font-size:12px">${L('newest first','नया ऊपर')}</small></h3>
   ${E?`<div class="slnotebox"><textarea class="inp" id="slNote" rows="2" maxlength="500" placeholder="${esc(+l.fo===meId()?L('Write a note','नोट लिखें'):L('Note for','नोट')+' '+enm(l.fo)+L(' (they get a notice)',' (उन्हें नोटिस जाएगा)'))}"></textarea><button class="btn btn-o btn-s" data-slnote>${L('Add note','नोट जोड़ें')}</button></div>`:''}
   ${(l.log||[]).slice().reverse().map(x=>`<div class="sltl ${x.kind==='move'?'mv':x.kind==='visit'?'':x.mgr?'mg':'nt'}"><b>${fd(x.d)}${x.tm?' '+x.tm:''}</b> <small>· ${x.kind==='visit'?(x.first?L('First visit','पहली विज़िट'):L('Follow-up','फ़ॉलो-अप')):x.kind==='move'?L('Date moved to ','तारीख़ बढ़ी: ')+fd(x.to):x.kind==='asg'?L('Assigned','असाइन'):x.mgr?L('Manager note','मैनेजर का नोट'):L('Note','नोट')} · ${esc(x.by?enm(x.by):L('System','सिस्टम'))}${x.kind==='visit'?(x.dist!=null?` · <span style="${x.far?'color:var(--bad);font-weight:600':''}">${mDist(x.dist)} ${x.far?'⚠':'✓'}</span>`:x.gps?' · '+L('location saved','लोकेशन सेव'):''):''}${x.gps?' · '+mapA(x.gps):''}</small><br>${esc(x.t||'')}${x.photo?`<br><img src="${esc(x.photo)}" alt="" class="slth" data-slimg>`:''}</div>`).join('')}</div></div>`}
function editModal(l){openModal(`<h3 style="margin-top:0">${L('Change details','डिटेल बदलें')} · ${esc(l.co)}</h3><div id="slDup"></div>${detailHTML(l)}<div id="slE" class="slerr"></div><div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${t_('save')}</button></div>`,
  (f,close)=>{const v=Object.fromEntries(new FormData(f)), e=needErr(v);if(e){const x=f.querySelector('#slE');if(x)x.textContent=e;return}readDetail(v,l);audit('New Clients','Details',l.co,'');close();toast(t_('saved'));render()});
  setTimeout(()=>{const m=document.querySelector('.modal');if(m){m.classList.add('slmodal');m.dataset.sllead=l.id}},0)}
function agreementDoc(l,noPrint){const r=l.req||{}, q=lastQ(l)||{}, org=orgName(), ex=e=>esc(e==null?'':String(e)), tot=+r.tot||qGuards(l), rate=+q.rate||0, gst=q.gst!==false, mon=tot*rate*(gst?1.18:1);
  let O={};try{O=ORGS||{}}catch(e){}let head='';try{head=ltHeadHTML()}catch(e){head=`<div style="font-size:20px;font-weight:700">${ex(org)}</div>`}
  const dt=T0(), start=l.dep||'', fo=empOf(l.fo)||{}, cl=`<b>${ex(l.co)}</b>, ${ex([l.addr||l.area,l.pin].filter(Boolean).join(' '))}${l.gst?', GSTIN '+ex(l.gst):''}`;
  const C=[['Scope of service','The Service Provider shall provide trained security guards at the Client\'s premises named above, in the number, shifts and grades given in Annexure B, to watch and guard the premises, control the entry and exit of people, vehicles and material, keep the registers agreed with the Client, and report any incident at once.'],
  ['Term','This agreement starts on the date of deployment'+(start?' ('+fd(start)+')':'')+' and stays in force for twelve (12) months. It renews for the same period unless either party gives notice under the clause on termination.'],
  ['Deployment and relievers','The Service Provider shall keep the agreed strength on every shift. A guard on weekly off or leave shall be replaced by a reliever at no extra cost. The Client may ask in writing for a guard to be replaced, and the Service Provider shall do so within 48 hours.'],
  ['Guards and supervision','The guards shall be medically fit, police verified and trained, and shall wear the uniform of the Service Provider. A supervisor or field officer of the Service Provider shall visit the site regularly and check the guards.'],
  ['Licence and law','The Service Provider holds a licence under the Private Security Agencies (Regulation) Act, 2005, and shall follow all labour laws, including the minimum wages, EPF, ESI, bonus, gratuity and payment of wages laws. The guards are employees of the Service Provider only, and no relation of employer and employee is made between the guards and the Client.'],
  ['Duties of the Client','The Client shall give the guards a place to sit, drinking water and a toilet, a copy of its site rules, and the names of the persons who may give instructions. The Client shall not ask the guards to do work other than security work.'],
  ['Charges','The charges are as per the quotation in Annexure A: '+rs(rate)+' per guard per month'+(gst?', plus GST at 18%':'')+', which comes to '+rs(mon)+' per month for '+tot+' guard(s). Overtime or an extra guard asked for by the Client is charged at the same rate, in proportion.'],
  ['Billing and payment','The Service Provider shall raise one bill each month on the man-days worked as per the attendance of the guards. The Client shall pay within seven (7) days of the bill. Late payment carries interest at 18% per year, and the Service Provider may stop the service if a bill is unpaid for more than thirty (30) days.'],
  ['Change in rates','When the government revises the minimum wages or a statutory contribution, the rates change from the same date in the same proportion, with written notice to the Client.'],
  ['Liability','The Service Provider is responsible for loss caused by proven negligence of its guards, up to one month\'s charges for each incident, after a joint enquiry and a police report where needed. It is not responsible for loss by fire, riot, armed attack or causes beyond the guards\' control.'],
  ['No hiring of guards','The Client shall not employ, directly or through another agency, a guard deployed under this agreement during the term and for twelve (12) months after it ends.'],
  ['Confidentiality','Each party shall keep the other\'s business information confidential, during and after this agreement.'],
  ['Termination','Either party may end this agreement by giving thirty (30) days\' notice in writing. The Client shall pay all charges up to the last day of service.'],
  ['Force majeure','Neither party is responsible for a failure caused by an act of God, war, riot, strike, epidemic or an order of the government.'],
  ['Disputes','The parties shall first try to settle a dispute by talks. A dispute not settled in thirty (30) days goes to a sole arbitrator under the Arbitration and Conciliation Act, 1996, appointed by both parties. The courts at the place of the Service Provider\'s head office have jurisdiction.'],
  ['Notices','A notice under this agreement is given in writing at the address of the party written above, by hand, post or email.'],
  ['Whole agreement','This agreement with its annexures is the whole agreement between the parties. A change is valid only when written and signed by both parties.']];
  const box='border:1px solid #cfdcdc;padding:6px 8px', sig=(a,b)=>`<div style="flex:1"><b>${a}</b><br>${ex(b)}<div style="margin-top:46px;border-top:1px solid #555;padding-top:3px">Signature, name and designation<br>Date and seal</div></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Service agreement · ${ex(l.co)}</title><style>
  body{margin:0;background:#fff}.pg{width:794px;max-width:100%;margin:0 auto;box-sizing:border-box;padding:48px 56px;color:#000;font:12.5px/1.6 Arial,sans-serif}
  h1{font-size:17px;text-align:center;letter-spacing:.5px;margin:18px 0 2px}h2{font-size:13.5px;margin:0 0 8px}.sub{text-align:center;color:#444;margin-bottom:14px}
  ol.cl{padding-left:20px;margin:6px 0}ol.cl li{margin:0 0 7px;text-align:justify}ol.cl b{display:inline}table{border-collapse:collapse;width:100%}
  .br{page-break-before:always;break-before:page}@media print{.pg{padding:28px 36px}}</style></head><body>
  <div class="pg">${head}
  <h1>SECURITY SERVICE AGREEMENT</h1><div class="sub">Agreement No. ${ex(qNo(l).replace('QTN','AGR'))} · ${fd(dt)}</div>
  <p>This Security Service Agreement is made on <b>${fd(dt)}</b> between:</p>
  <p><b>${ex(org)}</b>, ${ex(O.addr||O.address||'')}${O.lhId?', '+ex(O.lhId):''} (the <b>"Service Provider"</b>), and</p>
  <p>${cl}${l.rep?', represented by '+ex([l.rep,l.desig].filter(Boolean).join(', ')):''} (the <b>"Client"</b>).</p>
  <p>The Client wants security guards at its premises at <b>${ex(l.addr||l.area||l.co)}</b>, and the Service Provider, a licensed private security agency, has agreed to provide them on the terms below and the quotation accepted by the Client (Annexure A).</p>
  <h2>The parties agree as follows</h2>
  <ol class="cl">${C.map(c=>`<li><b>${c[0]}.</b> ${ex(c[1])}</li>`).join('')}</ol>
  <p>Signed by the parties on the date written above.</p>
  <div style="display:flex;gap:30px;margin-top:10px">${sig('For the Service Provider',org)}${sig('For the Client',l.co)}</div>
  <div style="display:flex;gap:30px;margin-top:22px">${sig('Witness 1','')}${sig('Witness 2','')}</div>
  </div>
  <div class="pg br"><h2 style="font-size:15px">Annexure A · Accepted quotation</h2><p style="margin:0 0 10px;color:#444">The quotation below, approved and accepted by the Client, is part of this agreement.</p>
  <div style="position:relative;border:1px solid #cfdcdc;padding:22px 26px">${q.v?qDoc(l,q,false):'No quotation'}</div></div>
  <div class="pg br"><h2 style="font-size:15px">Annexure B · Deployment schedule</h2>
  <table><tr><td style="${box}">Site</td><td style="${box}">${ex([l.co,l.addr||l.area,l.pin].filter(Boolean).join(', '))}</td></tr>
  <tr><td style="${box}">Start of deployment</td><td style="${box}">${start?fd(start):'To be agreed'}</td></tr>
  <tr><td style="${box}">Total guards</td><td style="${box}">${tot}${(+r.m||+r.f)?' (male '+(+r.m||0)+', female '+(+r.f||0)+')':''}</td></tr>
  <tr><td style="${box}">Shift</td><td style="${box}">${+r.sh||+l.sh||8} hours${(+r.day||+r.night)?' · day '+(+r.day||0)+', night '+(+r.night||0):''}</td></tr>
  <tr><td style="${box}">Weekly off</td><td style="${box}">Covered by relievers at no extra cost</td></tr>
  <tr><td style="${box}">Client contact</td><td style="${box}">${ex([l.rep,l.desig,l.mob].filter(Boolean).join(' · ')||'—')}</td></tr>
  <tr><td style="${box}">Service Provider contact</td><td style="${box}">${ex([fo.name,fo.mobile].filter(Boolean).join(' · ')||'—')}${O.lhPhone?' · Office '+ex(O.lhPhone):''}</td></tr></table>
  <div style="display:flex;gap:30px;margin-top:30px">${sig('For the Service Provider',org)}${sig('For the Client',l.co)}</div></div>
  ${noPrint?'':'<script>setTimeout(()=>print(),400)<\/script>'}</body></html>`}
try{window.slAgreementDoc=agreementDoc}catch(e){}
/* ---------- reminders: overdue follow-ups every morning, and the month before the client's agency contract ends ---------- */
function sweep(){const t=T0(), key=t+'|'+SLEAD.length+'|'+meId();if(sweep.k===key)return;sweep.k=key;let n=0;
  SLEAD.forEach(l=>{if(!canEdit(l)||!l.cEnd||l.cRemDone||l.sent||l.stg==='won')return;const rem=cRemOf(l.cEnd);if(!rem||t<rem)return;
    l.cRemDone=true;if(l.stg==='lost'){l.stg=(l.q||[]).length?'quo':l.req?'int':'fu'}if(!l.next||l.next>t)l.next=t;
    (l.log=l.log||[]).push({d:t,tm:hhmm(),t:`${L('The present agency contract ends in','अभी की एजेंसी का कॉन्ट्रैक्ट ख़त्म')} ${fm(l.cEnd)}. ${L('Follow-up made by itself.','फ़ॉलो-अप अपने आप बना।')}`,by:0,kind:'note'});
    notify([+l.fo],`${L('Agency contract ends','एजेंसी कॉन्ट्रैक्ट ख़त्म')} ${fm(l.cEnd)}: ${l.co}. ${L('Visit them now.','अभी विज़िट करें।')}`,{page:'sales'},'SLCE|'+l.id+'|'+l.cEnd);n++});
  const by={};SLEAD.forEach(l=>{if(open_(l)&&l.next&&l.next<t&&(+l.fo===meId()||isHR()))(by[l.fo]=by[l.fo]||[]).push(l.co)});
  Object.keys(by).forEach(fo=>{const xs=by[fo];notify([+fo],`${L('Follow-ups overdue','ओवरड्यू फ़ॉलो-अप')} (${xs.length}): ${xs.slice(0,4).join(', ')}${xs.length>4?' …':''}`,{page:'sales'},'SLOD|'+t);n++});
  /* every morning each reporting and functional manager gets the day before of the team */
  const y=ad(t,-1), mgrs=new Set();SLEAD.forEach(l=>mgrsOf(l.fo).forEach(m=>mgrs.add(m)));
  mgrs.forEach(m=>{let team;try{team=teamIds(m)}catch(e){return}const ls=SLEAD.filter(l=>team.has(+l.fo));if(!ls.length)return;const lg=ls.flatMap(l=>(l.log||[]).filter(x=>x.d===y));
    const v=lg.filter(x=>x.kind==='visit').length, mv=lg.filter(x=>x.kind==='move'), far=lg.filter(x=>x.far).length, od=ls.filter(l=>open_(l)&&l.next&&l.next<t).length;if(!v&&!mv.length&&!od)return;
    const mvBy={};mv.forEach(x=>{mvBy[x.by]=(mvBy[x.by]||0)+1});const top=Object.keys(mvBy).sort((a,b)=>mvBy[b]-mvBy[a])[0];
    notify([m],`${L('Team yesterday','टीम कल')}: ${v} ${L('visits','विज़िट')}, ${od} ${L('overdue','ओवरड्यू')}${mv.length?`, ${mv.length} ${L('dates moved','तारीख़ बढ़ीं')}${top?` (${enm(top)} ${mvBy[top]})`:''}`:''}${far?`, ${far} ${L('far from client','क्लाइंट से दूर')}`:''}`,{page:'sales',tab:'team'},'SLDAY|'+t);n++});return n}
/* ---------- tabs and page ---------- */
function tabsHTML(){const od=listOf().filter(l=>open_(l)&&l.next&&l.next<T0()).length;
  const tabs=[['mine',isMgr()?L('Clients','क्लाइंट'):L('My Clients','मेरे क्लाइंट')],['fu',(isMgr()?L('Follow-ups','फ़ॉलो-अप'):L('My Follow-ups','मेरे फ़ॉलो-अप'))+(od?` <i class="slbad">${od}</i>`:'')],...(isMgr()?[['team',L('Team report','टीम रिपोर्ट')],['pipe',L('Pipeline','पाइपलाइन')]]:[]),['quo',isMgr()?L('Quotations','कोटेशन'):L('My Quotations','मेरे कोटेशन')]];if(!tabs.some(x=>x[0]===SL.tab))SL.tab='mine';
  return `<div class="page-h"><div><h1>${L('New Clients','नए क्लाइंट')}</h1><p>${L('Visits, follow-ups, quotation and agreement. A final client goes to Active Clients.','विज़िट, फ़ॉलो-अप, कोटेशन और एग्रीमेंट। फ़ाइनल क्लाइंट एक्टिव क्लाइंट में जाता है।')}</p></div>${canA()?`<button class="btn btn-p" data-slnew>+ ${L('Add new client','नया क्लाइंट जोड़ें')}</button>`:''}</div>
  <div class="sltabs"><div class="tabs" style="margin-bottom:14px">${tabs.map(([k,l])=>`<button data-sltab="${k}" class="${SL.tab===k?'on':''}">${l}</button>`).join('')}</div></div>${SL.tab==='team'?teamHTML():SL.tab==='pipe'?pipeHTML():SL.tab==='quo'?qtHTML():SL.tab==='fu'?fuHTML():mineHTML()}`}
function page(){try{sweep()}catch(e){console.warn('sales sweep',e)}try{qSync()}catch(e){console.warn('sales qSync',e)}
  if(state.sltab){SL.tab=state.sltab;SL.lid=null;SL.mode=null;delete state.sltab}
  if(SL.mode==='new1'||SL.mode==='new2'){if(!canA()){SL.mode=null}else{if(SL.mode==='new1'&&!SL.gps&&!SL.gpsErr)setTimeout(takeGps,50);return SL.mode==='new2'?photoHTML():newHTML()}}
  if(SL.lid){if(SL.mode==='fuv'&&!SL.gps&&!SL.gpsErr)setTimeout(takeGps,50);return leadHTML()}return tabsHTML()}
try{
  MODS.push({id:'sales',name:['New Clients','नए क्लाइंट'],desc:['Field visits, follow-ups, quotation and agreement for new clients','नए क्लाइंट के लिए फ़ील्ड विज़िट, फ़ॉलो-अप, कोटेशन और एग्रीमेंट'],pages:['sales'],needs:[]});
  PAGEMOD.sales='sales';if(LIC&&LIC.mods&&!('sales' in LIC.mods))LIC.mods.sales=true;
  PAGES.push('sales');RIGHTS.admin.sales=['V','A','E','X'];RIGHTS.hr.sales=['V','A','E','X'];RIGHTS.manager.sales=['V','A','E'];RIGHTS.employee.sales=[];Object.keys(RIGHTS).forEach(r=>{if(!RIGHTS[r].sales)RIGHTS[r].sales=[]});
  /* an employee named as the field officer of a lead, or of a running site, gets New Clients by himself (no access profile needed) */
  try{AP_GIVEN.sales=a=>['V','A','E'].includes(a)&&(SLEAD.some(l=>+l.fo===meId()||myTeam().has(+l.fo))||(window.CLCLI||[]).some(c=>c.active!==false&&(+c.fo===meId()||myTeam().has(+c.fo))))}catch(e){}
  NAV.push({id:'sales',ic:'M3 3v18h18M7 15l4-4 3 3 5-6',roles:[],day:'—',built:true});
  {const g=NAVMODS.find(x=>x.h&&x.h[0]==='Clients & Sites');if(g)g.ids.unshift('sales');else NAVMODS.push({h:['Clients & Sites','क्लाइंट और साइट'],ids:['sales']})}
  Object.assign(T.en,{sales:'New Clients'});Object.assign(T.hi,{sales:'नए क्लाइंट'});
  PAGEFN.sales=()=>page();try{TABKEY.sales='sltab'}catch(e){}
  try{if(!DATASTORES.includes('SLEAD'))DATASTORES.push('SLEAD');if(!EMPSTORES.includes('SLEAD'))EMPSTORES.push('SLEAD')}catch(e){}
  try{if(!MODLIST.includes('sales'))MODLIST.push('sales')}catch(e){}
  try{SCHEDJOBS.push(['Follow-ups overdue and agency contracts ending','ओवरड्यू फ़ॉलो-अप और ख़त्म होते एजेंसी कॉन्ट्रैक्ट',()=>{sweep.k=null;return sweep()||0}])}catch(e){}
  const st=document.createElement('style');st.textContent=`.slg{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;align-items:start}@media(max-width:900px){.slg{grid-template-columns:minmax(0,1fr)}}
.sl-b{background:#e6f1fb;color:#185fa5}.sl-m{background:var(--line);color:var(--muted)}
.slnarrow{max-width:760px}.slprog{display:flex;gap:6px;max-width:760px;margin:-4px 0 12px}.slprog span{flex:1;height:4px;border-radius:4px;background:var(--line)}.slprog span.on{background:var(--teal)}
.slsec h3{margin:0 0 8px;font-size:15px}.slsec h3 small{color:var(--muted);font-weight:400;font-size:12px}
.slf{display:grid;grid-template-columns:repeat(auto-fit,minmax(11em,1fr));gap:2px 12px}.slf .slw{grid-column:1/-1}.slf label{font-size:12px}
.slgps{display:flex;gap:10px;align-items:center;border:1.5px dashed var(--teal);border-radius:12px;padding:10px 12px;margin-bottom:12px;background:var(--card)}.slgps b{display:block;font-size:14px}.slgps small{color:var(--muted);font-size:12px}.slgps.ok{border-style:solid;border-color:var(--ok);background:var(--ok-l)}.slgps.bad{border-style:solid;border-color:var(--bad);background:var(--bad-l)}
.slchips{display:flex;gap:6px;flex-wrap:wrap}.slchip{font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit;cursor:pointer;white-space:nowrap}.slchip.on{background:var(--teal);border-color:var(--teal);color:#fff}
.slcam{border-radius:12px;overflow:hidden;background:var(--bg);border:1px solid var(--line);max-width:420px}.slcam img{display:block;width:100%}.slnoph{aspect-ratio:4/3;display:grid;place-content:center;text-align:center;font-size:34px;color:var(--muted)}.slnoph small{font-size:13px}
.slnote{display:block;color:var(--muted);font-size:12px;margin-top:8px}.slerr{color:var(--bad);font-size:13px;margin:6px 0}.slbig{width:100%;max-width:420px;padding:11px;font-size:15px;margin-top:8px}.slbig:disabled{opacity:.5;cursor:not-allowed}
.sldup{background:var(--warn-l);color:var(--warn);border-radius:10px;padding:8px 12px;font-size:13px;margin-bottom:10px}.sldup small{color:inherit}
.slasgbar{background:var(--teal);color:#fff;border-radius:10px;padding:8px 12px;display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:13px;position:sticky;top:0;z-index:3}.slasgbar .btn-o{background:transparent;color:#fff;border-color:#fff}
.slqv{background:var(--teal)!important;color:#fff}.slqv small{color:#fff!important;opacity:.85}.sltk{cursor:pointer;border:2px solid transparent}.sltk:hover{border-color:var(--line)}.sltk.on{border-color:var(--teal);background:var(--teal-l)}.slgo{display:block;font-size:11px;color:var(--teal);margin-top:2px}.sltn{border:0;background:none;color:var(--teal);text-decoration:underline;cursor:pointer;font:inherit;padding:0 2px}.sltn.on{font-weight:700}
.slpkh{display:flex;justify-content:space-between;align-items:center;cursor:pointer;border-radius:8px;padding:4px 6px;margin:-4px -6px;border:2px solid transparent}.slpkh:hover{background:var(--bg)}.slpkh.on{border-color:var(--teal);background:var(--teal-l)}
.slsep{display:inline-block;width:1px;height:22px;background:var(--line);margin:0 4px;align-self:center}
.slks{display:grid;grid-template-columns:repeat(auto-fit,minmax(8.5em,1fr));gap:10px;margin-bottom:12px}.slk{margin:0!important;padding:9px 14px!important}.slk small{color:var(--muted);font-size:12px}.slk b{display:block;font-size:22px}
.sltbl td small{display:block;color:var(--muted);font-size:12px}.slnw{white-space:nowrap}.slempty{text-align:center;color:var(--muted);padding:20px!important}
.slfu{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--k);border-radius:10px;padding:10px 12px;margin-bottom:8px}.sld{text-align:center;line-height:1.1}.sld b{display:block;font-size:22px}.sld small{font-size:11.5px;color:var(--muted)}.slfu small{display:block;color:var(--muted);font-size:12.5px}.sla{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.slgrp{font-size:12.5px;font-weight:700;color:var(--muted);margin:14px 0 6px}.slbad{font-style:normal;background:var(--bad-l);color:var(--bad);border-radius:999px;padding:0 7px;font-size:11.5px;font-weight:700;margin-left:4px}
.slout{display:grid;gap:6px}.slout label{display:flex;gap:8px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:9px 12px;margin:0;font-size:14px;cursor:pointer}
.slpath{display:flex;gap:4px;flex-wrap:wrap;margin:10px 0}.slpath span{padding:3px 10px;border-radius:999px;font-size:12px;border:1px solid var(--line);white-space:nowrap;opacity:.65}.slpath span.done{background:var(--ok-l);color:var(--ok);border-color:transparent;opacity:1}.slpath span.now{background:var(--teal);color:#fff;border-color:var(--teal);opacity:1;font-weight:600}.slpath.lost span.now{background:var(--line);color:var(--muted);border-color:var(--line)}
.slkv{display:grid;grid-template-columns:repeat(auto-fit,minmax(12em,1fr));gap:6px;margin-top:8px}.slkv div{background:var(--bg);border-radius:8px;padding:6px 10px;font-size:12px;color:var(--muted)}.slkv b{display:block;color:var(--text,inherit);font-size:13.5px;overflow-wrap:anywhere}.slkv .miss{background:var(--bad-l)}.slkv .miss b{color:var(--bad)}
.sltl{border-left:2px solid var(--teal);padding:0 0 12px 12px;font-size:13px;overflow-wrap:anywhere}.sltl.mv{border-left-color:var(--warn)}.sltl.nt{border-left-color:var(--line)}.sltl small{color:var(--muted)}.slth{max-width:160px;max-height:130px;border-radius:7px;margin-top:5px;cursor:zoom-in}
.slmodal{max-width:860px!important}
.slbio{display:grid;grid-template-columns:repeat(auto-fit,minmax(8em,1fr));gap:6px;margin:0 0 12px}.slbio div{background:var(--bg);border-radius:8px;padding:6px 10px;font-size:12px;color:var(--muted)}.slbio b{display:block;font-size:16px;color:var(--text,inherit)}.slbio .bad{background:var(--bad-l)}.slbio .bad b{color:var(--bad)}
.slnotebox{display:flex;gap:8px;align-items:flex-end;margin-bottom:12px}.slnotebox textarea{flex:1}.sltl.mg{border-left-color:#185fa5;background:#e6f1fb55;border-radius:0 8px 8px 0;padding-top:4px}
@media(max-width:700px){.slks{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.slk{padding:7px 10px!important}.slk b{font-size:18px}.slh{display:none}.slfu{grid-template-columns:46px minmax(0,1fr)}.sla{grid-column:1/-1;justify-content:flex-start}}`;document.head.appendChild(st);
}catch(e){console.error('sales module',e)}
try{const _ph=placeholder;placeholder=function(P){return P==='sales'?page():_ph.apply(this,arguments)}}catch(e){}
try{const _ok=apSyncOk;apSyncOk=function(n,d){if(n==='SLEAD')return slCanWrite(n,d);return _ok.apply(this,arguments)}}catch(e){}
/* the open lead of the change-details window (it lives outside the page) */
/* what is typed is kept, so a redraw of the page never loses it */
function keep(){const f=document.getElementById('slNew');if(f&&SL.mode==='new1')SL.draft=Object.fromEntries(new FormData(f));
  if(SL.mode==='fuv'&&document.getElementById('slRm'))SL.fv={rm:document.getElementById('slRm').value,out:(document.querySelector('[name=slOut]:checked')||{}).value||'fu',nx:(document.getElementById('slNx')||{}).value||'',why:(document.getElementById('slWhy')||{}).value||''}}
const modalLead=el=>{const m=el.closest&&el.closest('.slmodal');return m?leadOf(m.dataset.sllead):null};
document.addEventListener('change',async ev=>{if(state.page!=='sales')return;const t=ev.target;keep();
  if(t.id==='slBr'){SL.br=t.value;render();return}
  if(t.matches('[data-slfo]')){SL.fo=t.value;render();return}
  if(t.matches('[data-sltfo]')){SL.tfo=t.value;SL.tkfo='';render();return}
  if(t.matches('[data-slqpf],[data-slqpt]')){SL[t.matches('[data-slqpf]')?'qpf':'qpt']=t.value;render();return}
  if(t.matches('[data-slpf],[data-slpt]')){SL[t.matches('[data-slpf]')?'pf':'pt']=t.value;render();return}
  if(t.matches('[data-slph]')&&t.files[0]){const l=SL.mode==='fuv'?leadOf(SL.lid):null;try{SL.photo=await stampPhoto(t.files[0],l?l.co:(SL.draft||{}).co);const p=document.getElementById('slPrev');if(p)p.outerHTML=`<img id="slPrev" src="${SL.photo}" alt="">`;document.querySelectorAll('[data-slsave],[data-slfusave]').forEach(b=>b.disabled=false);toast(L('Photo added','फ़ोटो जुड़ी'))}catch(e){toast(e.message)}t.value='';return}
  if(t.name==='slOut'){const lost=t.value==='lost', a=document.getElementById('slNxW'), b=document.getElementById('slWhyW');if(a)a.hidden=lost;if(b)b.hidden=!lost;return}
  if(t.id==='slRate'||t.id==='slGst'){qRateNow();}});
/* the total under the rate changes in place: a redraw here would swallow the tap on "Make quotation" that follows */
function qRateNow(){SL.rate=+(document.getElementById('slRate')||{}).value||0;SL.gst=(document.getElementById('slGst')||{}).value!=='0';const o=document.getElementById('slQtot');if(o)o.innerHTML=qTot(+o.dataset.tot||0,SL.rate,SL.gst)}
document.addEventListener('input',ev=>{if(state.page!=='sales')return;const t=ev.target;keep();
  if(t.id==='slRate'){qRateNow();return}
  if(['m','f','day','night'].includes(t.name)&&t.form&&t.form.querySelector('#slDN')){const F=t.form, g=k=>F.querySelector(`[name="${k}"]`);
    if(t.name==='night')t.dataset.own=1;
    if(t.name==='day'&&g('night')&&!g('night').dataset.own&&t.value!==''){g('night').value=Math.max(0,(+g('m').value||0)+(+g('f').value||0)-(+t.value||0))}
    F.querySelector('#slDN').innerHTML=dnLine(Object.fromEntries(new FormData(F)));return}
  if(t.matches('[data-slqq]')){SL.qq=t.value;const q=t.value.trim().toLowerCase();document.querySelectorAll('#slQt tbody tr[data-q]').forEach(r=>r.hidden=!!q&&!r.dataset.q.includes(q));return}
  if(t.matches('[data-sltq]')){SL.tq=t.value;const q=t.value.trim().toLowerCase();document.querySelectorAll('#slTd tbody tr[data-q]').forEach(r=>r.hidden=!!q&&!r.dataset.q.includes(q));return}
  if(t.matches('[data-slq]')){SL.q=t.value;const q=t.value.trim().toLowerCase();document.querySelectorAll('.sltbl tbody tr[data-q]').forEach(r=>r.hidden=!!q&&!r.dataset.q.includes(q));return}
  const f=t.form;if(f&&['co','mob','gst'].includes(t.name)){const d=f.querySelector('#slDup'), l=modalLead(f);if(d)d.innerHTML=dupHint(f.co.value,f.mob.value,f.gst.value,l&&l.id)}});
document.addEventListener('submit',ev=>{if(state.page!=='sales')return;const f=ev.target;
  if(f.id==='slNew'){ev.preventDefault();goStep2(f)}
  if(f.id==='slReq'){ev.preventDefault();const l=leadOf(SL.lid);if(!l||!canEdit(l))return;const v=Object.fromEntries(new FormData(f));l.req={tot:Math.max(0,+v.tot||0),m:+v.m||0,f:+v.f||0,day:+v.day||0,night:+v.night||0,sh:+v.sh||8};audit('New Clients','Requirement',l.co,l.req.tot+' guards');toast(t_('saved'));render()}});
document.addEventListener('click',ev=>{if(state.page!=='sales')return;const b=ev.target.closest('[data-slqpdf],[data-slsel],[data-slasg],[data-slqs],[data-slqper],[data-slpk],[data-sltk],[data-sltab],[data-slopen],[data-slback],[data-slint],[data-slqnew],[data-slqok],[data-slagr],[data-slsign],[data-slsend],[data-slgocl],[data-sllost],[data-slreopen],[data-slnew],[data-slcancel],[data-slstep1],[data-slsave],[data-slgps],[data-slnx],[data-slcf],[data-slff],[data-slfuv],[data-slmv],[data-slfusave],[data-sledit],[data-slimg],[data-slper],[data-slgofo],[data-slgood],[data-slxl],[data-slnote]');if(!b)return;const d=b.dataset;
  if(d.slnx){const f=b.closest('form,.card,.modal')||document, i=f.querySelector('[name=nx],#slNx');if(i)i.value=ad(T0(),+d.slnx);[...b.parentNode.children].forEach(x=>x.classList.toggle('on',x===b));keep();return}
  if('slgps' in d){takeGps();return}
  if('slimg' in d){try{const w=window.open('','_blank');if(w)w.document.write(`<img src="${b.src}" style="max-width:100%">`)}catch(e){}return}
  if(b.closest('.modal-bg'))return; /* the change-details window keeps its own buttons */
  if(d.sltab){SL.tab=d.sltab;render();return}
  if(d.slqpdf){ev.preventDefault();const [li,v]=d.slqpdf.split(':'), l=leadOf(+li), x=l&&(l.q||[]).find(z=>+z.v===+v);if(l&&x&&seeLead(l))qPdf(l,x);return}
  if('slsel' in d){ev.preventDefault();const sel=SL.sel instanceof Set?SL.sel:(SL.sel=new Set());if(d.slsel==='none')sel.clear();else if(d.slsel==='all'){const ids=[...document.querySelectorAll('.sltbl tbody tr[data-slopen]')].filter(r=>!r.hidden).map(r=>+(r.querySelector('[data-slsel]')||{dataset:{}}).dataset.slsel).filter(Boolean), on=ids.length&&ids.every(i=>sel.has(i));ids.forEach(i=>on?sel.delete(i):sel.add(i))}else if(d.slsel){const i=+d.slsel;sel.has(i)?sel.delete(i):sel.add(i)}else return;render();return}
  if('slasg' in d){if(!canAsg())return;asgModal(d.slasg?[+d.slasg]:[...(SL.sel||[])]);return}
  if(d.slqs){SL.qs=d.slqs;render();return}
  if(d.slqper){SL.qper=d.slqper;if(d.slqper==='custom'&&!SL.qpf){const r=perRange('month');SL.qpf=r[0];SL.qpt=r[1]}render();return}
  if(d.slcf){SL.cf=d.slcf;render();if(b.classList.contains('sltk')){const t=document.querySelector('#main .sltbl');if(t)t.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
  if(d.slff){SL.ff=d.slff;render();return}
  if('slpk' in d){SL.pk=SL.pk===d.slpk?'':d.slpk;render();if(SL.pk){const e=document.getElementById('slPk');if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
  if('sltk' in d){const fo=d.sltkfo||'';if(!d.sltk||(SL.tk===d.sltk&&(SL.tkfo||'')===fo)){SL.tk='';SL.tkfo=''}else{SL.tk=d.sltk;SL.tkfo=fo;SL.tq=''}render();if(SL.tk){const e=document.getElementById('slTd');if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
  if(d.slper){SL.per=d.slper;if(d.slper==='custom'&&!SL.pf){const r=perRange();SL.pf=r[0];SL.pt=r[1]}render();return}
  if(d.slgofo){SL.fo=d.slgofo;SL.tab='mine';SL.cf='all';render();scrollTo(0,0);return}
  if(d.slgood){SL.fo=d.slgood;SL.tab='fu';SL.ff='od';render();scrollTo(0,0);return}
  if(d.slxl){toXl(d.slxl);return}
  if('slnew' in d){SL.mode='new1';SL.draft=null;SL.photo='';SL.gps=null;SL.gpsErr='';render();scrollTo(0,0);return}
  if('slcancel' in d){const wasFu=SL.mode==='fuv';SL.mode=null;SL.draft=null;SL.photo='';if(!wasFu)SL.lid=null;render();scrollTo(0,0);return}
  if('slstep1' in d){SL.mode='new1';render();scrollTo(0,0);return}
  if('slsave' in d){saveNew();return}
  if(d.slopen){ev.stopPropagation();SL.lid=+d.slopen;SL.mode=null;SL.rate=SL.gst=null;render();scrollTo(0,0);return}
  if('slback' in d){SL.lid=null;SL.mode=null;render();return}
  if(d.slgocl){if(typeof clOpen==='function')clOpen(d.slgocl);return}
  if(d.slfuv){const x=leadOf(d.slfuv);if(!x||!canEdit(x))return;SL.lid=x.id;SL.mode='fuv';SL.fv={};SL.photo='';SL.gps=null;SL.gpsErr='';render();scrollTo(0,0);return}
  if(d.slmv){const x=leadOf(d.slmv);if(x&&canEdit(x))moveModal(x);return}
  const l=leadOf(SL.lid);if(!l||!canEdit(l))return;const logIt=(t,x={})=>{(l.log=l.log||[]).push({d:T0(),tm:hhmm(),t,by:meId(),kind:'note',...x})};
  if('slfusave' in d){fuSave(l);return}
  if('sledit' in d){editModal(l);return}
  if('slnote' in d){const tx=((document.getElementById('slNote')||{}).value||'').trim();if(!tx)return toast(L('Write the note','नोट लिखें'));const mg=+l.fo!==meId();
    (l.log=l.log||[]).push({d:T0(),tm:hhmm(),t:tx,by:meId(),kind:'note',mgr:mg?1:0});if(mg)(window.notifyAs||notify)([+l.fo],`${L('Note from','नोट')} ${enm(meId())} · ${l.co}: ${tx.slice(0,80)}`,{page:'sales'},'SLNOTE|'+l.id+'|'+l.log.length);
    audit('New Clients','Note',l.co,'');toast(mg?L('Note added. The field officer gets a notice.','नोट जुड़ा। फ़ील्ड ऑफ़िसर को नोटिस गया।'):L('Note added','नोट जुड़ा'));render();return}
  if('slint' in d){l.stg='int';l.req=l.req||{tot:(l.m+l.f)||1,m:l.m,f:l.f,day:+l.day||0,night:+l.night||0,sh:l.sh};logIt(L('Marked interested','इंटरेस्टेड मार्क किया'),{to:'int'});audit('New Clients','Interested',l.co,'');render();return}
  if('slqnew' in d){const v=+(document.getElementById('slRate')||{}).value||0, g=(document.getElementById('slGst')||{}).value!=='0';if(!v)return toast(L('Write the rate','रेट लिखें'));if(qAp(lastQ(l))==='pend')return toast(L('Wait for the approval of the last version','पिछले वर्ज़न के अप्रूवल का इंतज़ार करें'));
    const wf=qWf(), prev=(l.q||[]).map(z=>({v:z.v,rate:z.rate,ap:qAp(z)}));l.q=l.q||[];const x={v:l.q.length+1,rate:v,gst:g,d:T0(),by:meId()};l.q.push(x);qNo(l);l.stg=l.q.length>1?'neg':'quo';
    let sent='';if(wf){const R=l.req||{tot:(+l.m||0)+(+l.f||0)||1}, need=[R.tot+' '+L('guards','गार्ड'),[(+l.m||0)&&l.m+' M',(+l.f||0)&&l.f+' F'].filter(Boolean).join(' · '),(l.sh||8)+' h'+((+R.day||+R.night)?' ('+L('day','दिन')+' '+(+R.day||0)+', '+L('night','रात')+' '+(+R.night||0)+')':'')].filter(Boolean).join(' · '), cur=l.cur==='agency'?(l.agency||L('Agency','एजेंसी'))+(l.curRate?' · '+rs(l.curRate):''):l.cur==='inhouse'?L('Own guards','अपने गार्ड'):'';
      const i=wfStart({wf,type:'Quotation',subject:+l.fo||meId(),title:`${L('Quotation','कोटेशन')} V${x.v}: ${l.co}`,payload:{lead:l.id,v:x.v,co:l.co,area:l.area||'',br:l.br||'',fo:l.fo,guards:R.tot,need,rate:v,gst:g,month:Math.round(qMonth(l,x)),prev,cur},action:'quote',by:meId(),opener:{page:'sales',tab:'quo'}});
      if(i){x.inst=i.id;x.ap='pend';sent=' · '+L('sent for approval','अप्रूवल के लिए भेजा')}}
    logIt(L('Quotation V','कोटेशन V')+l.q.length+' '+rs(v)+sent);SL.rate=SL.gst=null;audit('New Clients','Quotation',l.co,'V'+l.q.length+' '+v+(x.inst?' WFI':''));toast(L('Quotation V','कोटेशन V')+l.q.length+sent);render();return}
  if('slqok' in d){const v=+(document.getElementById('slRate')||{}).value||0, g=(document.getElementById('slGst')||{}).value!=='0', q=lastQ(l);
    if(!qOk(q))return toast(qAp(q)==='pend'?L('Wait for the approval of V','V के अप्रूवल का इंतज़ार करें ')+q.v:L('V'+q.v+' was rejected. Make a new version.','V'+q.v+' अस्वीकृत है। नया वर्ज़न बनाएँ।'));
    if(qWf()&&v&&(v!==q.rate||g!==(q.gst!==false)))return toast(L('The rate changed: make a new version first. It goes for approval.','रेट बदला है: पहले नया वर्ज़न बनाएँ। वो अप्रूवल में जाएगा।'));if(v&&(v!==q.rate||g!==(q.gst!==false))){l.q.push({v:l.q.length+1,rate:v,gst:g,d:T0(),by:meId()})}l.ag='made';logIt(L('Quotation final ','कोटेशन फ़ाइनल ')+rs(lastQ(l).rate)+'. '+L('Agreement made.','एग्रीमेंट बना।'));SL.rate=SL.gst=null;audit('New Clients','Quotation approved',l.co,'V'+lastQ(l).v);toast(L('Approved. Agreement made','अप्रूव। एग्रीमेंट बना'));render();return}
  if('slagr' in d){try{const u=URL.createObjectURL(new Blob([agreementDoc(l)],{type:'text/html'}));window.open(u,'_blank')}catch(e){toast(e.message)}return}
  if('slsign' in d){l.ag='signed';l.stg='won';l.won=T0();l.next='';logIt(L('Agreement signed. Client won.','एग्रीमेंट साइन। क्लाइंट जीता।'));audit('New Clients','Won',l.co,'');toast(L('Client won. Now give the deployment date.','क्लाइंट जीत लिया। अब डिप्लॉयमेंट तारीख़ दें।'));render();return}
  if('slsend' in d){if(l.sent)return;const dep=(document.getElementById('slDep')||{}).value||'';if(!dep)return toast(L('Give the deployment date','डिप्लॉयमेंट तारीख़ दें'));
    const q=lastQ(l)||{}, r=l.req||{};const c=clAddClient({name:l.co,branch:l.br,fo:l.fo,str:+r.tot||(l.m+l.f)||1,rate:+q.rate||0,gst:q.gst!==false,person:l.rep,mobile:l.mob,address:[l.addr||l.area,l.pin].filter(Boolean).join(' '),lead:l.id});
    c.start=dep;if(l.gst)c.gstin=l.gst;l.dep=dep;l.sent=c.id;l.sentAt=T0();logIt(L('Sent to Active Clients. Deployment ','एक्टिव क्लाइंट में भेजा। डिप्लॉयमेंट ')+fd(dep));audit('New Clients','Sent to Active Clients',l.co,dep);toast(l.co+' '+L('is now in Active Clients','अब चालू साइट में'));render();return}
  if('sllost' in d){openModal(`<h3 style="margin-top:0">${L('Not interested','इंटरेस्टेड नहीं')} · ${esc(l.co)}</h3><label>${L('Reason','कारण')}</label><select class="inp" name="why">${LOSTWHY.map(x=>`<option>${esc(L(x[0],x[1]))}</option>`).join('')}</select><label>${L('Note','नोट')}</label><textarea class="inp" name="note" rows="2"></textarea>${l.cEnd?'':`<label>${L('Their agency contract ends (if known)','उनकी एजेंसी का कॉन्ट्रैक्ट कब ख़त्म (अगर पता हो)')}</label><input class="inp" type="month" name="cEnd">`}<div class="acts"><button type="button" class="btn btn-o" data-close>${t_('cancel')}</button><button class="btn btn-p">${L('Mark not interested','इंटरेस्टेड नहीं मार्क करें')}</button></div>`,
    (f,close)=>{const v=Object.fromEntries(new FormData(f));l.stg='lost';l.lostWhy=[v.why,(v.note||'').trim()].filter(Boolean).join(' · ');l.next='';if(v.cEnd){l.cEnd=v.cEnd;l._cEnd=v.cEnd;l.cRemDone=false}logIt(L('Not interested: ','इंटरेस्टेड नहीं: ')+l.lostWhy);audit('New Clients','Lost',l.co,l.lostWhy);close();render()});return}
  if('slreopen' in d){l.stg=(l.q||[]).length?((l.q.length>1)?'neg':'quo'):l.req?'int':'fu';l.next=ad(T0(),7);logIt(L('Opened again','दोबारा खोली'));render();return}});
})();
