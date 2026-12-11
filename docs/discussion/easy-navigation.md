# Easy navigation: fewer clicks, less to remember

Approved mockup: https://claude.ai/artifact/Djhkqkv4ttjwEFvNaev6Xi
Code: `app/nav2.js`, the menu in `sbEnhance` (`app/index.html`), My Space rows in `app/myspace.js`, search order in `app/smartsearch.js`.

## 1. Shorter menu
- Manager, HR, Admin, and an employee with modules of his own: My Space is one row. A plain employee (no module of his own) still gets the My Space sections.
- 8 modules or fewer: no groups to open. The modules are listed straight under "My modules".
- A plain employee's own modules (given by an access profile, or work HR gave him by name) show under "My modules". Modules every employee has stay inside My Space.

## 2. Recent
- The last 5 screens opened (page and tab) show at the top of the menu, under Pinned. Kept per person and role in the browser (localStorage), so a new browser starts empty.

## 3. Search box in the header
- Clicking or typing in it opens the existing search window (Ctrl K) with what was typed.
- Everyday words are understood: chhutti/leave, hazri/attendance, tankhwah/salary/payslip, manzoor/approval, guard/Client Live, kharcha/expense, shikayat/complaint and more (`SYN` in nav2.js).
- Screens come before "choose the employee" tasks, so Enter on "chhutti manzoor" opens Leave > Approvals.
- On a phone the header has no room: the search box stays at the top of the menu.

## 4. My work page (`mywork`)
- One card per module the person has, in the colour of its menu group, with the module's icon. Every screen is a small tile (initials, name, red count). Cards are grouped like the menu (People, Time & Pay, ...). Style picked from three options (B, tiles): https://claude.ai/artifact/CNidBVKb2ifFb38BF8T2xE
- Counts are the person's pending Inbox items for that module; a screen shows a count only where the Inbox item names that exact tab.
- A screen opened from here shows "My work > Module > Screen" at the top. Hidden for a plain employee with no module of his own.

## Left menu in one sequence (Dec 2026)

- "My Space" is no longer a separate heading. It is one row in Home, after My Work: Dashboard → Cockpit → Analytics → Inbox → My Work → My Space → Reports.
- A plain employee's My Space sections show right under the My Space row.
- Home and My modules have no ▾ arrow because they never close. Only groups that open and close have the arrow.
- A closed group shows how many modules it has, for example "People · 5".
- Team is in Home, right under Reports, and shows only to a person who has someone reporting to them (directly or below). It is no longer under People, and the manager's People group is called People (not "My Team").
- An employee-role person who has people reporting to them also gets Team (view only), with only their own team in it. The server already lets them read their reportees' attendance, so no database change was needed. Their other pages stay "self only".
- Dec 2026: the Recent list is removed from the left menu (the user did not like it). Search and Pin stay.
- Clients & Sites shows in Home, right under Reports, for a manager or employee who is named as the field officer of a lead (New Clients) or a running site, or who gets these pages from an access profile. It is then not repeated in My Work, My modules or My Space's "Other work". Admin and HR keep it in the Business group.
- Update: Clients & Sites is in Home under Reports for everybody who has it, Admin and HR too (not in the Business group any more). A plain employee gets it only when named as field officer or given it by an access profile. When the module is off, nobody sees it.
