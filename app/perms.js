/* One-time permission screen "Allow these once": shown after the app is installed and the person logs in, and again only if a permission
   is switched off later. Needs the native MhrTrack plugin (new APK). Every row shows ✔ (done) or ✖ (to do) with one button. */
(function(){
'use strict';
const isApp=()=>{try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(e){return false}};
let P=null;const plug=()=>{if(P)return P;try{if(isApp()&&Capacitor.isPluginAvailable('MhrTrack'))P=Capacitor.registerPlugin('MhrTrack')}catch(e){}return P};
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const ONCE='mhr_perm_once',AUTO='mhr_auto_done';
let open=false,laterAt=0,tried={};

async function items(){
  const st=await plug().getStatus(),c=jget('mhr_trk_cfg',null),trk=!!(c&&c.on),out=[];
  /* ok = done; need = Done is not allowed while it is not done */
  out.push({k:'loc',ok:trk?(st.fine&&st.bg):st.fine,need:1,a:(st.fine&&trk)?'app':'req',w:['loc'],t:trk?L('Location: Allow all the time','लोकेशन: हमेशा अनुमति दें'):L('Location','लोकेशन'),d:trk?L('Needed in duty hours. Open Permissions › Location and choose "Allow all the time".','ड्यूटी के घंटों में ज़रूरी। Permissions › Location में "हमेशा अनुमति" चुनें।'):L('To punch in from the right place.','सही जगह से पंच करने के लिए।'),b:L('Allow','अनुमति दें')});
  out.push({k:'cam',ok:st.cam,need:1,a:'req',w:['cam'],t:L('Camera','कैमरा'),d:L('For the selfie at punch-in.','पंच-इन की सेल्फ़ी के लिए।'),b:L('Allow','अनुमति दें')});
  out.push({k:'notif',ok:st.notif,need:1,a:'req',w:['notif'],t:L('Notifications','नोटिफ़िकेशन'),d:L('To tell you about approvals and your work.','अप्रूवल और आपके काम की ख़बर के लिए।'),b:L('Allow','अनुमति दें')});
  if(trk){
    out.push({k:'gps',ok:st.gps,need:1,a:'location',t:L('GPS is On','GPS चालू करें'),d:L('Turn on Location (GPS) on the phone.','फ़ोन में लोकेशन (GPS) चालू करें।'),b:L('Open setting','सेटिंग खोलें')});
    out.push({k:'act',ok:st.act,need:0,a:'req',w:['act'],t:L('Physical activity','फ़िज़िकल एक्टिविटी'),d:L('For your step count.','आपके क़दम गिनने के लिए।'),b:L('Allow','अनुमति दें')});
    out.push({k:'batt',ok:st.batt,need:0,a:'battery',t:L('Battery: No restriction','बैटरी: कोई रोक नहीं'),d:L('The phone shows one Allow box. Without it some phones stop tracking.','फ़ोन एक Allow बॉक्स दिखाएगा। इसके बिना कुछ फ़ोन ट्रैकिंग बंद कर देते हैं।'),b:L('Allow','अनुमति दें')});
    if(st.auto)out.push({k:'auto',ok:localStorage.getItem(AUTO)==='1',need:0,a:'autostart',t:L('Auto-start','ऑटो-स्टार्ट'),d:L('Opens the right page of your phone. Switch Mirror-HR on there, then come back.','फ़ोन का सही पेज खुलेगा। वहाँ Mirror-HR को चालू करें, फिर वापस आएँ।'),b:L('Open','खोलें')});
  }
  return out;
}
async function act(it){
  const p=plug();
  if(it.a==='req'){
    if(tried[it.k]){await p.openSettings({type:'app'})}      /* asked before and still missing: the phone will not ask again, so open Settings */
    else{tried[it.k]=1;await p.requestPerms({which:it.w})}
  }else{await p.openSettings({type:it.a});if(it.k==='auto')localStorage.setItem(AUTO,'1')}
}
async function show(force){
  if(open||!plug())return;
  if(!force&&document.querySelector('.mhroff-ov'))return;            /* wait for the PIN screen */
  let list;try{list=await items()}catch(e){return}
  const todo=x=>!x.ok, first=localStorage.getItem(ONCE)!=='1', trk=list.some(x=>x.k==='gps');
  /* show when something needed is missing, or once after install when tracking is on and battery / auto-start are not done */
  if(!list.some(x=>todo(x)&&x.need)&&!(first&&trk&&list.some(x=>todo(x))))return;
  open=true;let warn=false;
  const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:2147483150;background:#0b3b36;overflow:auto;padding:16px;font-family:system-ui';
  const draw=()=>{o.innerHTML='<div style="background:#fff;border-radius:16px;padding:16px;max-width:380px;margin:20px auto"><h2 style="margin:0 0 4px;font-size:18px">'+L('Allow these once','इन्हें एक बार अनुमति दें')+'</h2><p style="font-size:13px;color:#4b5b5a;margin:0 0 10px">'+(trk?L('Mirror-HR records your location only during duty hours. Nothing is recorded on weekly off, holiday or leave days. Tap each item, then Allow.','Mirror-HR सिर्फ़ ड्यूटी के घंटों में आपकी लोकेशन दर्ज करता है। साप्ताहिक अवकाश, छुट्टी और लीव के दिन कुछ दर्ज नहीं होता। हर आइटम दबाकर Allow करें।'):L('Punch-in and your work need them. It takes a minute.','पंच-इन और आपके काम के लिए ज़रूरी हैं। एक मिनट लगेगा।'))+'</p>'
    +list.map((x,i)=>'<div style="border:1px solid #dfe7e6;border-radius:12px;padding:10px;margin-bottom:8px;display:flex;gap:10px;align-items:center"><span style="font-weight:700;color:'+(x.ok?'#11683f':'#a12')+'">'+(x.ok?'✔':'✖')+'</span><div style="flex:1"><b style="font-size:14px">'+x.t+'</b>'+(x.ok?'':'<br><small style="color:#4b5b5a">'+x.d+'</small>')+'</div>'+(x.ok?'':'<button data-i="'+i+'" style="padding:9px 12px;border:0;border-radius:9px;background:#0b3b36;color:#fff;font-weight:600">'+x.b+'</button>')+'</div>').join('')
    +(warn?'<p style="color:#a12;font-size:12.5px;margin:4px 0">'+L('Please allow the items marked ✖ above (Location, Camera, Notifications, GPS).','ऊपर ✖ वाले आइटम (लोकेशन, कैमरा, नोटिफ़िकेशन, GPS) को अनुमति दें।')+'</p>':'')
    +'<button id="pm_re" style="width:100%;padding:12px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-weight:600;font-size:15px">'+L('Done, continue','हो गया, आगे बढ़ें')+'</button><button id="pm_x" style="width:100%;padding:10px;border:0;background:none;color:#0b3b36;margin-top:4px">'+L('Later','बाद में')+'</button></div>';
    o.querySelectorAll('[data-i]').forEach(b=>b.onclick=async()=>{try{await act(list[+b.dataset.i])}catch(e){}setTimeout(()=>recheck(true),1200)});
    o.querySelector('#pm_re').onclick=()=>recheck(false);
    o.querySelector('#pm_x').onclick=()=>{laterAt=Date.now();o.remove();open=false}};
  const recheck=async(quiet)=>{try{list=await items()}catch(e){return}warn=false;
    if(!list.some(x=>todo(x)&&x.need)){if(!quiet){localStorage.setItem(ONCE,'1');o.remove();open=false;try{window.TRKTICK&&TRKTICK()}catch(e){}return}}
    else if(!quiet)warn=true;
    draw()};
  draw();document.body.appendChild(o);
}
/* on open: once the login is ready; later when the app comes back to the front after 10 minutes */
const wait=setInterval(()=>{if(window.LIVE&&LIVE.on&&LIVE.profile&&!LIVE.support&&plug()){clearInterval(wait);setTimeout(()=>show(),1500);
  /* the PIN screen may still be up: look again a few times */
  let n=0;const again=setInterval(()=>{if(++n>8||open){clearInterval(again);return}show()},4000)}},2000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&window.LIVE&&LIVE.profile&&!LIVE.support&&Date.now()-laterAt>10*60000)setTimeout(()=>show(),800)});
window.PERMS={show:()=>show(true)};
})();
