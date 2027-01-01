/* Module names and descriptions in the platform console (client modules, quotation, trial) follow the names and work of the screens today. */
(function(){
const U={
 cockpit:[['Employee 360','कर्मचारी 360'],['Search an employee and see everything in one place: profile, attendance, salary, leave, performance, history, assets, letters, and the profile change requests. Actions are in the search box (Ctrl K) and Mirror One; pending work is in the Inbox; the employee upload is in Administration › Import center.','एक जगह किसी भी कर्मचारी की पूरी जानकारी: प्रोफ़ाइल, हाज़िरी, सैलरी, छुट्टी, परफ़ॉर्मेंस, इतिहास, एसेट, पत्र और प्रोफ़ाइल बदलाव की माँग। एक्शन सर्च बॉक्स (Ctrl K) और Mirror One में हैं; बाकी काम Inbox में; कर्मचारी अपलोड Administration › Import center में।']],
 analytics:[['Analytics (Dashboard tab)','एनालिटिक्स (डैशबोर्ड का टैब)'],['The Analytics tab of the Dashboard: module-wise charts, tables, filters, drill-down and export, built on the ERP data the client already has','डैशबोर्ड का एनालिटिक्स टैब: मॉड्यूल के हिसाब से चार्ट, टेबल, फ़िल्टर, ड्रिल-डाउन और एक्सपोर्ट, क्लाइंट के मौजूदा ERP डेटा पर']],
 workforce:[['Workforce','वर्कफ़ोर्स'],['Employee list, organization structure view, attrition and retention, uniform and ID card. The manpower plan is set in Core Setting › Organization; the employee upload is locked until a plan exists.','कर्मचारी सूची, ऑर्गनाइज़ेशन स्ट्रक्चर व्यू, एट्रिशन और रिटेंशन, यूनिफ़ॉर्म और ID कार्ड। मैनपावर प्लान Core Setting › Organization में बनता है; प्लान बनने तक कर्मचारी अपलोड बंद रहता है।']],
 recruit:[['Recruitment','भर्ती'],['Manpower plan, requisitions (also raised from a shortage), vacancies by stage, candidates, interviews and offers','मैनपावर प्लान, माँग (कमी से भी बनती है), स्टेज के हिसाब से वैकेंसी, उम्मीदवार, इंटरव्यू और ऑफ़र']],
 requests:[['My Requests and Exit reasons','मेरी माँगें और एक्ज़िट कारण'],['All requests of an employee in one place, resignation, and exit reasons and insights. Resignation approval, exit interview and withdrawal come as tasks in the Inbox.','एक कर्मचारी की सारी माँगें एक जगह, इस्तीफ़ा, और एक्ज़िट के कारण व इनसाइट। इस्तीफ़ा मंज़ूरी, एक्ज़िट इंटरव्यू और वापसी Inbox में टास्क बनकर आती हैं।']],
 clientlive:[['Clients & Sites','क्लाइंट और साइट'],['Running clients and their sites: dashboard of site-wise attendance, strength, guard deployment (mapping), site attendance, billing and payments','चल रहे क्लाइंट और उनकी साइट: साइट के हिसाब से हाज़िरी का डैशबोर्ड, स्ट्रेंथ, गार्ड की तैनाती (मैपिंग), साइट हाज़िरी, बिलिंग और भुगतान']],
 pms:[null,['KPI engine, evaluation, audits, career growth, business data and PMS letters','KPI इंजन, मूल्यांकन, ऑडिट, करियर ग्रोथ, बिज़नेस डेटा और PMS पत्र']]};
function apply(){try{MODS.forEach(m=>{const u=U[m.id];if(!u)return;if(u[0])m.name=u[0];if(u[1])m.desc=u[1]})}catch(e){console.warn('modnames',e)}}
apply();
try{Object.assign(T.en,{clientlive:'Clients & Sites'});Object.assign(T.hi,{clientlive:'क्लाइंट और साइट'})}catch(e){}
/* the Administration menu is in A-Z order of what the person sees */
try{const _r=render;render=function(){try{const g=NAVMODS.find(x=>x.h&&x.h[0]==='Administration');if(g)g.ids.sort((a,b)=>String(t(a)).localeCompare(String(t(b)),state.lang==='hi'?'hi':'en',{sensitivity:'base'}))}catch(e){}return _r.apply(this,arguments)}}catch(e){}
/* Core Setting sections (the Administration flyout) in A-Z order */
try{const _ns=navSections;navSections=function(P){const r=_ns.apply(this,arguments);if(P!=='settings'||!Array.isArray(r))return r;
 return r.slice().sort((a,b)=>String(a.label).localeCompare(String(b.label),state.lang==='hi'?'hi':'en',{sensitivity:'base'}))}}catch(e){}
/* Import center (Administration) and the employee upload are not tied to the PMS or Employee 360 module: every client that has an admin has them */
try{delete PAGEMOD.import;delete PAGEMOD.ck_imp}catch(e){}
})();
