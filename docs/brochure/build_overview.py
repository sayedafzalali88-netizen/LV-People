import html,re
E=html.escape
G=[
('HOME','होम','#2a9d8f',[
 ('Dashboard','आज का हाल एक नज़र में',['कितने उपस्थित, अनुपस्थित, छुट्टी पर, वीकली ऑफ़','फ़ंक्शन, डिपार्टमेंट, ब्रांच, डिवीज़न से फ़िल्टर','My Performance, My Target, Salary Earned','मॉड्यूल-वार चार्ट (Analytics)']),
 ('Inbox','आपका इंतज़ार कर रहा हर काम, एक जगह',['मंज़ूरी, करने के काम और जानकारी, तीन हिस्सों में','कर्मचारी के नाम या कोड से खोजकर वहीं मंज़ूर','कई मंज़ूरियाँ एक साथ, पूरा क्रम (trail) देखना','आख़िरी तारीख़, रिमाइंडर और escalation']),
 ('Employee 360','एक कर्मचारी की पूरी जानकारी',['प्रोफ़ाइल, दस्तावेज़, हाज़िरी, सैलरी, एडवांस','छुट्टी, खर्च, असेट, ट्रेनिंग, पत्र, परफ़ॉर्मेंस','HR यहीं से मैनेजर बदल सकता है, छुट्टी लगा सकता है','कर्मचारी को सिर्फ़ अपना डेटा दिखता है']),
 ('My Requests','अपनी सब रिक्वेस्ट और उनकी स्थिति',['छुट्टी, खर्च, असेट, पत्र, इस्तीफ़ा','हर रिक्वेस्ट कहाँ अटकी है, साफ़ दिखता है']),
 ('My Space','मेरे सब काम एक पेज पर',['हर मॉड्यूल में मेरा बाकी काम, गिनती के साथ']),
 ('Support Hub','HR, IT और Admin की मदद',['टिकट, escalation, शिकायत (grievance)','नॉलेज बेस और काम के बाद रेटिंग']),
 ('Reports','118 रिपोर्ट, 16 विषयों में',['कर्मचारी, पेरोल, हाज़िरी, भर्ती, PMS, ट्रेनिंग, खर्च आदि','PAN, आधार में सिर्फ़ आख़िरी 4 अंक']),
 ('Clients & Sites','सिक्योरिटी एजेंसी का पूरा काम',['क्लाइंट, साइट, गार्ड की तैनाती, साइट की हाज़िरी','GST टैक्स इनवॉइस और भुगतान','New Clients: विज़िट, फ़ॉलो-अप, कोटेशन, एग्रीमेंट','Daily Surveillance: QR राउंड, हैंडओवर, घटना, साइट विज़िट','क्लाइंट पोर्टल: क्लाइंट का अपना लॉगिन']),
 ('Team','मैनेजर के लिए टीम',['टीम की आज की हाज़िरी, स्थिति और चेक-इन']),
]),
('PEOPLE','लोग','#35b6a3',[
 ('Employees','कर्मचारी सूची और रिकॉर्ड',['नया कर्मचारी, प्रोफ़ाइल बदलना, export','Excel से एक साथ सैकड़ों कर्मचारी','मैनेजर बदलना (मंज़ूरी के साथ), पुराना पेंडिंग काम नए मैनेजर को']),
 ('Recruitment','भर्ती और जॉइनिंग',['मैनपावर प्लान, रिक्वायरमेंट, खाली पद, उम्मीदवार','इंटरव्यू, ऑफ़र, करियर पेज, रेफ़रल','जॉइनिंग के 8 काम: KYC, सैलरी, स्टैच्युटरी, KPI, मैनेजर, शिफ़्ट, लेटर']),
 ('Workforce','संगठन और एग्ज़िट',['ऑर्गनाइज़ेशन स्ट्रक्चर, attrition और retention','यूनिफ़ॉर्म और ID कार्ड','इस्तीफ़ा, exit interview, असेट वापसी, full & final']),
 ('Engagement & Rewards','जुड़ाव और सम्मान',['नोटिस बोर्ड, पोल, सर्वे, बधाई, पत्र','हर तिमाही का रिवॉर्ड: सिस्टम खुद बताता है कौन योग्य है','Hall of Fame']),
]),
('TIME & PAY','समय और वेतन','#f0a14a',[
 ('Time Office','हाज़िरी और छुट्टी',['शिफ़्ट, वीकली ऑफ़, छुट्टियों का कैलेंडर','पंच सुधार और मैनुअल मार्क (उपस्थित, अनुपस्थित, छुट्टी, आधा दिन)','ओवरटाइम, लंच ओवरस्टे, मासिक हाज़िरी बंद करना','छुट्टी: आवेदन, बैलेंस, कैश, शॉर्ट लीव, comp-off','बायोमेट्रिक, मोबाइल, सेल्फ़ी और लोकेशन पंच']),
 ('Payroll','हाज़िरी से सीधे सैलरी',['महीने की सैलरी, पे-स्लिप, भुगतान, एडवांस','PF, ESIC, PT, TDS, LWF','इन्सेंटिव, फ़ुल एंड फ़ाइनल, टैक्स डिक्लेरेशन']),
 ('Expense','खर्च और यात्रा',['एडवांस, क्लेम, बिल से सेटलमेंट','यात्रा की मंज़ूरी, एकाउंट्स से भुगतान और रजिस्टर']),
]),
('PERFORMANCE & GROWTH','परफ़ॉर्मेंस और ग्रोथ','#9b7be0',[
 ('PMS','KPI से परफ़ॉर्मेंस',['KPI असाइन, स्कोर, इवैल्यूएशन, ऑडिट','काउंसलिंग, PIP, परफ़ॉर्मेंस केस','करियर ग्रोथ और प्रमोशन']),
 ('Training','सीखना और जाँच',['ट्रेनिंग कैलेंडर, कोर्स, टेस्ट, वाइवा','इंडक्शन और OJT कोचिंग, प्रगति']),
 ('My Assignment','मीटिंग और रोज़ के काम',['मीटिंग, निर्णय और उनके एक्शन','To Do, टास्क असाइन, Today\'s Challenge','स्टोर के काम: रिफ़िलिंग, स्टॉक ऑडिट, CCTV, मेंटेनेंस']),
]),
('BUSINESS','बिज़नेस','#e08b7b',[
 ('Assets','कंपनी की संपत्ति',['किसके पास क्या, इन्वेंटरी, मेंटेनेंस','असेट की रिक्वेस्ट और एग्ज़िट पर वापसी']),
 ('CRM & ER','ग्राहक और कर्मचारी संबंध',['ग्राहक फ़ीडबैक, शिकायतें, डेली टारगेट','डुप्लीकेट एंट्री की जाँच']),
 ('Marketing','मार्केटिंग',['कैंपेन, कंटेंट कैलेंडर, रिव्यू, पोस्ट परफ़ॉर्मेंस']),
 ('Stock Management','स्टॉक',['स्टॉक ageing की समीक्षा और ज़रूरतें (KPI में जाता है)']),
 ('Library','पॉलिसी और SOP',['वर्शन के साथ, कर्मचारी ने पढ़ा या नहीं','HR Assistant: पॉलिसी से जवाब']),
 ('Business Data','व्यापार के आँकड़े',['सेल्स, स्टोर, HR, ट्रेनिंग, मार्केटिंग, ऑपरेशन्स','ये आँकड़े सीधे KPI में जाते हैं']),
]),
('ADMINISTRATION','प्रशासन','#6fa3d9',[
 ('Core Setting','पूरी कंपनी की सेटिंग',['संगठन: ब्रांच, डिपार्टमेंट, डेज़िग्नेशन, करियर लेवल','अधिकार (access) और कौन क्या देखे','मंज़ूरी के कदम और नोटिफ़िकेशन','शिफ़्ट, छुट्टी, सैलरी और खर्च के नियम','ऑडिट लॉग: किसने कब क्या बदला']),
 ('Import center','डेटा लाना',['संगठन, कर्मचारी, मशीन पंच, KPI रिपोर्ट Excel/CSV से']),
 ('Tracking','ड्यूटी में लोकेशन (सिर्फ़ Admin)',['सिर्फ़ ड्यूटी के घंटों में, वीकली ऑफ़/छुट्टी/लीव पर बंद']),
]),
]
def mod(m):
    n,t,b=m
    return f'<div class="m"><b>{E(n)}</b><span class="t">{E(t)}</span><ul>'+''.join(f'<li>{E(x)}</li>' for x in b)+'</ul></div>'
def grp(g,pages):
    k,h,c,ms=g
    return f'<div class="gh" style="background:{c}"><b>{E(k)}</b><span>{E(h)}</span></div><div class="mg">'+''.join(mod(m) for m in ms)+'</div>'
# pages: home (9 modules) alone; people+time; perf+biz; admin
def page(parts,n):
    return f'<div class="pg">{"".join(parts)}<div class="ft"><span>mirrorhr.pro</span><span>पेज {n}</span></div></div>'
menu=[ [grp(G[0],0)], [grp(G[1],0),grp(G[2],0),grp(G[3],0)], [grp(G[4],0),grp(G[5],0)] ]
s=open('overview.html').read()
# strip menu pages if previously inserted
s=re.sub(r'<!--MENU-->.*?<!--/MENU-->','',s,flags=re.S)
css='''.gh{color:#fff;border-radius:10px;padding:7px 13px;margin:2px 0 8px;display:flex;justify-content:space-between;align-items:baseline}.gh b{font-size:16px;letter-spacing:.04em}.gh span{font-size:13px;opacity:.95}
.mg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.m{border:1px solid #cfe0dd;border-radius:10px;padding:8px 11px;background:#fff;break-inside:avoid;page-break-inside:avoid}.m b{font-size:13.5px;color:#0b3b36;display:block}.m .t{color:#0f766e;font-size:11px;font-weight:600;display:block;margin-bottom:3px}.m ul{margin:0;padding-left:16px;font-size:11.5px;line-height:1.4}.m li{margin:1px 0}
'''
if '.gh{' not in s: s=s.replace('</style>',css+'</style>')
title='<h2 style="margin-top:0">ERP के हर हिस्से में क्या होता है</h2>'
mp=''.join(page(([title] if i==0 else [])+p,3+i) for i,p in enumerate(menu))
# insert after 2nd page (before page "काम कैसे चलता है")
marker='<div class="pg">\n<h2>काम कैसे चलता है'
assert marker in s
s=s.replace(marker,'<!--MENU-->'+mp+'<!--/MENU-->'+marker)
# renumber later pages
s=s.replace('पेज 3/4','पेज 6').replace('पेज 4/4','पेज 7').replace('पेज 1/4','पेज 1').replace('पेज 2/4','पेज 2')
open('overview.html','w').write(s)
