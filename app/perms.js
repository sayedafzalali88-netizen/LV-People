/* Permission pop-up: every time the Android app opens (or comes back after a while), check the phone permissions
   and, if something is missing, show what is missing with a button for each. Needs the native MhrTrack plugin (new APK). */
(function(){
'use strict';
const isApp=()=>{try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(e){return false}};
let P=null;const plug=()=>{if(P)return P;try{if(isApp()&&Capacitor.isPluginAvailable('MhrTrack'))P=Capacitor.registerPlugin('MhrTrack')}catch(e){}return P};
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
let open=false,laterAt=0,tried={};

async function items(){
  const st=await plug().getStatus(),c=jget('mhr_trk_cfg',null),trk=!!(c&&c.on),out=[];
  if(!st.fine)out.push({k:'loc',a:'req',w:['loc'],t:L('Location','लोकेशन'),d:L('To punch in from the right place.','सही जगह से पंच करने के लिए।'),b:L('Allow','अनुमति दें')});
  if(!st.cam)out.push({k:'cam',a:'req',w:['cam'],t:L('Camera','कैमरा'),d:L('For the selfie at punch-in.','पंच-इन की सेल्फ़ी के लिए।'),b:L('Allow','अनुमति दें')});
  if(!st.notif)out.push({k:'notif',a:'req',w:['notif'],t:L('Notifications','नोटिफ़िकेशन'),d:L('To tell you about approvals and your work.','अप्रूवल और आपके काम की ख़बर के लिए।'),b:L('Allow','अनुमति दें')});
  if(trk){
    if(st.fine&&!st.bg)out.push({k:'bg',a:'app',t:L('Location: Allow all the time','लोकेशन: हमेशा अनुमति दें'),d:L('Tracking is On for you. Open Settings › Permissions › Location and choose "Allow all the time".','आपके लिए ट्रैकिंग चालू है। Settings › Permissions › Location में "हमेशा अनुमति दें" चुनें।'),b:L('Open setting','सेटिंग खोलें')});
    if(!st.gps)out.push({k:'gps',a:'location',t:L('GPS is On','GPS चालू करें'),d:L('Turn on Location (GPS) on the phone.','फ़ोन में लोकेशन (GPS) चालू करें।'),b:L('Open setting','सेटिंग खोलें')});
    if(!st.act)out.push({k:'act',a:'req',w:['act'],t:L('Physical activity','फ़िज़िकल एक्टिविटी'),d:L('For your step count.','आपके क़दम गिनने के लिए।'),b:L('Allow','अनुमति दें')});
    if(!st.batt)out.push({k:'batt',a:'battery',adv:1,t:L('Battery: Unrestricted (advised)','बैटरी: Unrestricted (सुझाव)'),d:L('Some phones switch tracking off without it. On Xiaomi / Oppo / Vivo also turn on Autostart.','कुछ फ़ोन इसके बिना ट्रैकिंग बंद कर देते हैं। Xiaomi / Oppo / Vivo में Autostart भी चालू करें।'),b:L('Open setting','सेटिंग खोलें')});
  }
  return out;
}
async function act(it){
  const p=plug();
  if(it.a==='req'){
    if(tried[it.k]){await p.openSettings({type:'app'})}      /* asked before and still missing: the phone will not ask again, so open Settings */
    else{tried[it.k]=1;await p.requestPerms({which:it.w})}
  }else await p.openSettings({type:it.a});
}
async function show(force){
  if(open||!plug())return;
  if(!force&&document.querySelector('.mhroff-ov'))return;            /* wait for the PIN screen */
  let list;try{list=await items()}catch(e){return}
  if(!list.some(x=>!x.adv))return;                                    /* only the advised item is missing: no pop-up */
  open=true;
  const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:2147483150;background:#0b3b36;overflow:auto;padding:16px;font-family:system-ui';
  const draw=()=>{o.innerHTML='<div style="background:#fff;border-radius:16px;padding:16px;max-width:380px;margin:20px auto"><h2 style="margin:0 0 4px;font-size:18px">'+L('Allow these for Mirror-HR','Mirror-HR के लिए इन्हें अनुमति दें')+'</h2><p style="font-size:13px;color:#4b5b5a;margin:0 0 10px">'+L('Punch-in and your work need them. It takes a minute.','पंच-इन और आपके काम के लिए ज़रूरी हैं। एक मिनट लगेगा।')+'</p>'
    +list.map((x,i)=>'<div style="border:1px solid #dfe7e6;border-radius:12px;padding:10px;margin-bottom:8px"><b style="font-size:14px">'+x.t+'</b> <span style="font-size:11px;color:'+(x.adv?'#8a5a00':'#a12')+'">'+(x.adv?L('Advised','सुझाव'):L('Not allowed','अनुमति नहीं'))+'</span><br><small style="color:#4b5b5a">'+x.d+'</small><button data-i="'+i+'" style="display:block;width:100%;margin-top:6px;padding:9px;border:0;border-radius:9px;background:#0b3b36;color:#fff;font-weight:600">'+x.b+'</button></div>').join('')
    +'<button id="pm_re" style="width:100%;padding:12px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-weight:600;font-size:15px">'+L('I did it, check again','मैंने कर दिया, फिर जाँचें')+'</button><button id="pm_x" style="width:100%;padding:10px;border:0;background:none;color:#0b3b36;margin-top:4px">'+L('Later','बाद में')+'</button></div>';
    o.querySelectorAll('[data-i]').forEach(b=>b.onclick=async()=>{try{await act(list[+b.dataset.i])}catch(e){}setTimeout(recheck,1200)});
    o.querySelector('#pm_re').onclick=recheck;
    o.querySelector('#pm_x').onclick=()=>{laterAt=Date.now();o.remove();open=false}};
  const recheck=async()=>{try{list=await items()}catch(e){return}if(!list.some(x=>!x.adv)){o.remove();open=false;try{window.tick&&tick()}catch(e){}}else draw()};
  draw();document.body.appendChild(o);
}
/* on open: once the login is ready; later when the app comes back to the front after 10 minutes */
const wait=setInterval(()=>{if(window.LIVE&&LIVE.on&&LIVE.profile&&!LIVE.support&&plug()){clearInterval(wait);setTimeout(()=>show(),1500);
  /* the PIN screen may still be up: look again a few times */
  let n=0;const again=setInterval(()=>{if(++n>8||open){clearInterval(again);return}show()},4000)}},2000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&window.LIVE&&LIVE.profile&&!LIVE.support&&Date.now()-laterAt>10*60000)setTimeout(()=>show(),800)});
window.PERMS={show:()=>show(true)};
})();
