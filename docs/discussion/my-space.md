# My Space

Approved mockup: https://claude.ai/artifact/RNx5ko24JxAjtDBLQPtdEn

## What was agreed
1. A plain employee's menu shows only Home and My Space. The other module groups are hidden from the menu (they still come up in the menu search and Ctrl K).
2. Manager, HR and Admin also get My Space for their own things. Team and HR work stays in the modules.
3. My Space is one page: tiles on top, then every "my" section of every module, grouped by kind of work.

## How it works (code: `app/myspace.js`, sidebar: `sbEnhance` in `app/index.html`)
- Page id `myspace`, viewable by every role except platform. No module of its own, so it is never switched off.
- Tiles: today's attendance, leave balance, last published payslip (net), my KPI score this month, open support tickets, running requests. A tile shows only when its module is on and the person may see it.
- Sections: Attendance & leave, Pay, Work & performance, Learning, Requests & help, Company, Profile. Each item points to a page and a tab value (`MS_SECS`). It shows only when `can(page,'V')` and that tab exists for this person, so licences and rights are respected by themselves.
- For a plain employee, anything else he can open (for example Stock ageing or CRM & Sales pipeline) is listed under "Other work", so no access is lost when the menu hides modules.
- An item opens the module's own screen. The breadcrumb at the top changes to "My Space › Section › Item". For a plain employee the module's own tab strip stays visible, because his menu does not list the module's sections.
- Menu: under My Space there is one row per section. My Profile, My Requests and My Asset are no longer separate menu rows (they are inside My Space). The old quick doors (My attendance, My leaves, My payslip) are replaced by My Space.
- Search box on the page filters the items.

## Who gets Marketing, Audits, Stock ageing, Client Live and CRM & Sales (decided after My Space went live)
A plain employee no longer gets these five by default (they used to show under "Other work" for everyone).
- Marketing and CRM & Sales: only through an access profile. Client Live and CRM & Sales were added to the access profile list.
- PMS Audits: through an access profile that gives PMS add or edit, or when HR has named the person the auditor of an audit (`auditorOfAny`).
- Stock ageing: through an access profile, or when the person is named as a stock reviewer (`AP_GIVEN.stock`).
- Client Live: through an access profile, or when the person is the field officer of a client (`AP_GIVEN.clientlive`, in clientlive.js). He still sees only his own clients.
- Managers, HR and Admin keep their rights as before.
- A field officer who is a plain employee now needs an access profile with CRM & Sales to make field visits.
