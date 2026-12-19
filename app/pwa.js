/* Install on the phone: service worker (offline shell) and an "Install app" bar */
(function(){
try{if('serviceWorker' in navigator&&location.protocol.startsWith('http')&&!/^(localhost|127\.)/.test(location.hostname)||(location.hostname==='localhost'&&location.search.includes('sw=1')))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
let ev=null;const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const dismissed=()=>{try{return localStorage.getItem('mhr_install_no')==='1'}catch(e){return false}};
function bar(){if(!ev||standalone()||dismissed()||document.getElementById('mhrInst'))return;
 const d=document.createElement('div');d.id='mhrInst';
 d.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;background:#0b3b36;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 24px #0005;font:14px system-ui,Arial';
 const hi=(document.documentElement.lang||'').startsWith('hi');
 d.innerHTML='<div style="flex:1"><b>Mirror-HR</b><div style="opacity:.85;font-size:13px">'+(hi?'ऐप की तरह होम स्क्रीन पर लगाएँ':'Add it to your home screen like an app')+'</div></div><button id="mhrInstGo" style="background:#C9A227;color:#16282A;border:0;border-radius:10px;padding:10px 14px;font-weight:700;min-height:44px">'+(hi?'इंस्टॉल':'Install')+'</button><button id="mhrInstNo" aria-label="Close" style="background:none;border:0;color:#fff;font-size:22px;min-width:44px;min-height:44px">×</button>';
 document.body.appendChild(d);
 d.querySelector('#mhrInstGo').onclick=async()=>{try{ev.prompt();await ev.userChoice}catch(e){}ev=null;d.remove()};
 d.querySelector('#mhrInstNo').onclick=()=>{try{localStorage.setItem('mhr_install_no','1')}catch(e){}d.remove()}}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;setTimeout(bar,4000)});
addEventListener('appinstalled',()=>{ev=null;const d=document.getElementById('mhrInst');if(d)d.remove()});
})();
