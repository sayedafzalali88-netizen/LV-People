import html
E=html.escape
CSS="""
@page{size:A4 landscape;margin:10mm}
*{box-sizing:border-box}body{font-family:'Segoe UI',system-ui,Arial,sans-serif;color:#1d2b2a;margin:0;font-size:11.5px;line-height:1.35}
h1{font-size:26px;margin:0;color:#fff}h2{font-size:17px;margin:0 0 3px;color:#0b3b36}
.top{background:#0b3b36;color:#fff;padding:18px 22px;border-radius:10px;margin-bottom:12px}.top p{margin:4px 0 0;color:#c9e6e1;font-size:12.5px}
.sec{page-break-inside:avoid;border:1px solid #cfe0dd;border-radius:10px;padding:10px 12px;margin:0 0 10px;background:#fff}
.sec .why{color:#556;font-size:11px;margin:0 0 8px}
.n{display:inline-block;background:#0f766e;color:#fff;border-radius:50%;width:22px;height:22px;text-align:center;line-height:22px;font-weight:700;margin-right:6px;font-size:12px}
.fl{display:flex;flex-wrap:wrap;align-items:stretch;gap:0;margin:4px 0}
.b{border:1.5px solid #0f766e;background:#eef8f6;border-radius:8px;padding:6px 8px;min-width:96px;max-width:150px;font-size:10.8px}
.b b{display:block;font-size:11px;color:#0b3b36}.b small{display:block;color:#556;margin-top:2px;font-size:9.8px}
.b.ap{border-color:#c98a00;background:#fff6dd}.b.ok{border-color:#11683f;background:#e3f6ea}.b.no{border-color:#a12;background:#fdecec}.b.sy{border-color:#667;background:#f1f3f5}
.ar{align-self:center;color:#0f766e;font-weight:700;padding:0 5px;font-size:15px}
.lg{font-size:10px;color:#556;margin:4px 0 0}
.tag{display:inline-block;border-radius:10px;padding:1px 7px;font-size:9.8px;margin-right:4px}.t1{background:#fff6dd;color:#7a5200}.t2{background:#e3f6ea;color:#11683f}.t3{background:#f1f3f5;color:#445}
table{width:100%;border-collapse:collapse;font-size:10.5px}th{background:#0b3b36;color:#fff;text-align:left;padding:5px 7px}td{border-bottom:1px solid #dde8e6;padding:4px 7px;vertical-align:top}
.pb{page-break-before:always}.note{background:#f4f9f8;border-left:4px solid #0f766e;padding:6px 9px;margin:6px 0;font-size:11px}
"""
def box(t,s='',k=''):return f'<div class="b {k}"><b>{E(t)}</b>{"<small>"+E(s)+"</small>" if s else ""}</div>'
def flow(*items):
    out=[]
    for i,x in enumerate(items):
        if i:out.append('<div class="ar">→</div>')
        out.append(box(*x) if isinstance(x,tuple) else x)
    return '<div class="fl">'+''.join(out)+'</div>'
secs=[]
n=[0]
def sec(title,why,*body,notes=''):
    n[0]+=1
    secs.append(f'<div class="sec"><h2><span class="n">{n[0]}</span>{E(title)}</h2><p class="why">{E(why)}</p>{"".join(body)}{("<p class=lg>"+notes+"</p>") if notes else ""}</div>')
leg='<span class="tag t1">Peela = approval ka step</span><span class="tag t2">Hara = poora hua</span><span class="tag t3">Dhoosar = system khud karta hai</span>'
sec('Naya employee: bharti se joining tak','Kaun kya karta hai: manpower plan se employee ke active hone tak.',
 flow(('Manpower plan','HR Manager banata hai'),('Approval','HR Manager → Division Manager','ap'),('Requisition','HR Manager approve karta hai','ap'),('Vacancy','stage ke hisaab se candidates'),('Interview aur offer','recruiter / HR'),('Joining','Employee Master record bana')),
 flow(('1 Master record','Employee ka record'),('2 KYC','bank, PAN, Aadhaar, photo'),('3 Salary structure','assign aur approve'),('4 Statutory','PF, ESIC, PT, TDS, LWF'),('5 KPI','assign'),('6 Reporting manager','assign'),('7 Shift','assign'),('8 Appointment letter','letter workflow','ap')),
 flow(('Ye 8 kaam HR ke Inbox me task bante hain','','sy'),('Sab ho gaye','','ok'),('Employee active','login aur app','ok')),
 notes='Candidate bina login ke career portal ya joining link se apply / details bhar sakta hai. Bulk me employees Import center se aate hain. CTC upload me nahi hota, salary structure se aata hai.')
sec('Roz ki hazri se mahine ki salary tak','Ye sabse bada chain hai. Har kadi me kaun zimmedar hai.',
 flow(('1 Punch','biometric machine, app (selfie + location) ya GPS','sy'),('2 Din ka status','shift ke hisaab se P, L, A, HD, WOP, HP, LV','sy'),('3 Galti sudhaar','Missed punch: employee Attendance request → Reporting Manager → HR Manager','ap'),('Ya Manual mark','Time Office / HR khud: Present, Absent, Weekly off, Holiday, Leave (aadha din alag)')),
 flow(('4 Leave','employee apply → Reporting Manager ya HR approve','ap'),('5 Attendance Processing','mahina band karna. Pending leave ya request wale roke jate hain','sy'),('6 Payroll draft','salary run, half day = aadha LOP','sy'),('7 Payments aur Payslip','run lock hone ke baad','ok'),('8 Statutory aur Accounts','PF, ESIC, PT, TDS','sy')),
 notes='Lock hue mahine me manual mark nahi hota. Manager ko team ki payslip nahi dikhti. Payslip employee ko tabhi dikhti hai jab run publish ho.')
sec('Leave ka process','Apply, approve aur balance.',
 flow(('Employee leave apply karta hai','type, dates, reason'),('Check','balance, notice, overlap, sandwich rule','sy'),('Approve','Reporting Manager ya HR','ap'),('Balance se kat-ta hai','attendance me LV','ok')),
 flow(('Cancel','employee maange'),('Approve','Reporting Manager','ap'),('Balance wapas','ok'),('Leave Encash','employee → Reporting Manager → HR Manager','ap'),('Short leave','ghanton ki, mahine ki limit')),
 notes='HR "leave on behalf" bhi laga sakta hai (turant approve kar sakta hai). Time Office ke Manual mark me bhi Leave lag sakti hai, balance se katkar.')
sec('Approval ka niyam (sab processes ke liye)','Ye ek hi engine hai, isliye sab jagah ek jaisa chalta hai.',
 flow(('Shuru karne wala','employee / HR / manager'),('Step 1','jaise Reporting Manager','ap'),('Step 2','jaise HR Manager','ap'),('Step 3','jaise Division Manager / Director','ap'),('Approved','kaam apne aap lagu hota hai','ok')),
 '<div class="note"><b>Admin ka niyam:</b> Admin jab kisi dusre ke liye kuch shuru kare to wo turant approved aur lagu. Admin ki apni cheez (apni leave, expense, istifa) doosre se hi approve hoti hai. History me "Auto-approved (Admin)" likha rehta hai.<br><b>Inbox:</b> har approver ko apne Inbox me task dikhta hai. Employee naam ya code se search karke uske sab pending kaam dekh aur approve kar sakte hain. Der hone par reminder, phir escalation (manager, phir upar).<br><b>"First available":</b> us role ka jo pehla active insaan mile. Role ka koi na ho to HR ko jata hai.</div>')
sec('Salary, advance aur incentive','Paise se jude badlav aur unki manzoori.',
 flow(('Salary structure assign','Reporting Manager','ap'),('Salary revision','Division Manager','ap'),('Salary advance','Reporting Manager → HR (badi rakam: + Division Manager)','ap'),('Incentive structure','Reporting Manager','ap'),('Salary lines (arrear, allowance)','HR Manager','ap')),
 notes='Salary YTD, increment aur revision Employee 360 se HR karta hai. Naya manager badalne par ye approvals naye manager ke paas jaate hain (agar tick ho).')
sec('Expense aur travel','Kharcha, advance aur bill ka settlement.',
 flow(('Employee: claim ya advance','bill upload'),('Reporting Manager','','ap'),('HR Manager','','ap'),('Accounts Desk','disburse / payment'),('Register','record','ok')),
 flow(('Travel request','Reporting Manager → HR (badi trip: → Director) ','ap'),('Expense advance','Reporting Manager → HR','ap'),('Advance ka settlement','bill se match')))
sec('Manager badalna (Change manager)','Ek ya kai employees ka manager ek saath.',
 flow(('Employee 360 ya Employees page se','"Change manager" chuno'),('Kaun, naya manager, reason','pending kaam bhi dena ho to tick'),('Approval WF-030','HR → Division Manager (Admin ho to seedha)','ap'),('Manager badla','history aur notification','ok'),('Pending kaam','purane manager ka naye ko','ok')))
sec('Istifa aur exit','Resignation se full and final tak.',
 flow(('Resignation','employee ki request'),('Reporting Manager','','ap'),('HR Manager','','ap'),('Exit interview','Exit ke karan record','sy'),('Asset handover','laptop, ID, uniform wapas'),('Full & final','Payroll me','sy'),('Exit','login band','ok')))
sec('Performance (PMS)','KPI se rating, counselling aur career tak.',
 flow(('KPI assign','har employee ko'),('Data aata hai','import, sales, attendance se apne aap'),('Score desk / evaluation','manager aur HR'),('Mahina close','Close PMS Month','sy'),('Counselling / PIP','HR → Floor Manager (PIP letter)','ap'),('Career growth','HR → Division Manager','ap'),('Performance separation','HR → Division Manager','ap')))
sec('Naya client se bill tak (security agency)','Clients & Sites ka poora chakra.',
 flow(('Field visit aur follow-up','New Clients'),('Quotation','wage breakup ke saath. Reporting Manager → Division Manager','ap'),('Agreement','terms Core Setting se'),('Client live','site, post, guard mapping'),('Roz ka kaam','Daily Surveillance (niche)'),('Site attendance','guard ki hazri se')),
 flow(('Mahine ka bill','Tax Invoice (GST)'),('Payments','jama / baaki'),('Client portal','client apni attendance aur bill dekhe')),
 notes='Quotation approve hone ke baad hi client ko jati hai.')
sec('Daily Surveillance (guard, supervisor, field officer)','Kaun kya bharta hai aur kise khabar jati hai.',
 flow(('Security guard','Round (QR + GPS), Duty handover, Gate register, Incident'),('Supervisor','Daily report, incident band kare'),('Field officer','Site visit: GPS, client se baat, photo, guards ki jaanch, action points, rating'),('Site ke log notify','incident par FO + supervisor ko turant','sy')),
 notes='Round me GPS na mile ya checkpoint se 150 m se door ho to entry par flag lagta hai. Admin, HR aur manager Overview dekhte hain.')
sec('Tracking aur selfie (Android app)','Employee ke liye simple, Admin ke liye control.',
 flow(('App install','APK'),('Ek baar permission','location, camera, notification, battery, auto-start'),('Admin tracking ON karta hai','kis kis ki'),('Duty ghanto me record','"You are under tracking" patti','sy'),('Weekly off / holiday / leave','band','no'),('Sirf Admin dekhta hai','route aur status','ok')),
 notes='Selfie sirf HR/Admin aur us insaan ke manager ko dikhti hai. Tracking token ka sirf hash rakha jata hai.')
sec('Support ticket aur shikayat','HR, IT, Admin ko request.',
 flow(('Ticket','employee'),('HR / IT / Admin support','levels'),('Der hone par escalation','upar ke level','sy'),('Band karna','employee rating deta hai','ok')),
 notes='Grievance aur Knowledge Base alag tab me hain.')
# table
wf=[("WF-001","PIP letter","HR Manager shuru → Floor Manager"),("WF-002","Salary assignment","Reporting Manager"),("WF-003/004","Salary advance","Reporting Manager → HR Manager (badi rakam: → Division Manager)"),("WF-005","Decision","Division Manager → HR Manager"),("WF-006","Content (marketing)","Reporting Manager → HR Manager"),("WF-007","Incentive structure","Reporting Manager"),("WF-008","Salary revision","Division Manager"),("WF-009","Career growth","HR Manager → Division Manager"),("WF-010","Performance separation","HR Manager → Division Manager"),("WF-011","Statutory assignment","Division Manager"),("WF-012","Manpower plan row","HR Manager → Division Manager"),("WF-013","Requisition","HR Manager"),("WF-014","Additional manpower","Division Manager"),("WF-015","Location request","Reporting Manager → HR Manager"),("WF-016","Overtime","Reporting Manager → HR Manager"),("WF-017","Expense advance","Reporting Manager → HR Manager"),("WF-018","Expense claim","Reporting Manager → HR Manager"),("WF-019/020/021","Travel request","Reporting Manager → HR Manager (badi: → Director; sirf Director)"),("WF-022","Resignation","Reporting Manager → HR Manager"),("WF-023","Asset request","Reporting Manager → HR Manager"),("WF-024/025","Letter","HR Manager ya Director"),("WF-026","Profile change (employee)","HR Manager"),("WF-027","Leave encashment","Reporting Manager → HR Manager"),("WF-028","Evidence photo","Reporting Manager → HR Manager"),("WF-029","Salary lines","HR Manager"),("WF-030","Manager change","HR Manager shuru → Division Manager"),("WF-031","Quotation","Reporting Manager → Division Manager"),("WF-032","Attendance request","Reporting Manager → HR Manager"),("WF-033","Punch location","Reporting Manager → HR Manager")]
rows=''.join(f'<tr><td>{a}</td><td>{E(b)}</td><td>{E(c)}</td></tr>' for a,b,c in wf)
html_=f'<!doctype html><html><head><meta charset="utf-8"><title>Mirror-HR internal process flows</title><style>{CSS}</style></head><body><div class="top"><h1>Mirror-HR: internal process flow</h1><p>Har kaam kaun shuru karta hai, kaun approve karta hai, aur aage kya hota hai. Sirf apne team ke liye. {leg}</p></div>'+''.join(secs[:6])+''.join(secs[6:])+f'<div class="pb"></div><div class="sec"><h2>Appendix: approval workflows (ERP me kaise set hain)</h2><p class="why">Core Setting › Approvals me inhe badla ja sakta hai. "Reporting Manager" = us employee ka manager. Division Manager / HR Manager / Director = role dharak ka pehla active insaan.</p><table><tr><th style="width:110px">Workflow</th><th style="width:230px">Kis cheez ka</th><th>Kaun approve karta hai (kram se)</th></tr>{rows}</table></div></body></html>'
open('internal-process-flow.html','w').write(html_)
