/* Phone app: the page is loaded from the web, without the @capacitor/core library, so Capacitor.registerPlugin does not exist there and the
   phone's own parts (tracking service, permission screen, fingerprint) were never reached. The phone puts them in Capacitor.Plugins; this gives them out.
   Trial: only for the clients listed below, because it also starts the punch-in block of people marked "Block punch-in". Empty the list check (return true) to open it for all. */
(function(){
var PILOT=['demo'];
function open(){try{var c=window.LIVE&&LIVE.on&&LIVE.client&&String(LIVE.client.code||'').toLowerCase();return PILOT.indexOf(c)>=0}catch(e){return false}}
var C=window.Capacitor;
if(C&&C.isNativePlatform&&C.isNativePlatform()&&!C.registerPlugin)C.registerPlugin=function(n){
  if(!open())throw new Error('Not open for this client');
  var p=C.Plugins&&C.Plugins[n];if(!p)throw new Error('Plugin missing: '+n);return p};
})();
