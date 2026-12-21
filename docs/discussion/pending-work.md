# Pending work: status on 20 Dec 2026 (read this first)

The list further down is from 11 Dec 2026. Since then these were built and are live: Open Positions, Sites (strength and bill per site), client portal part 2, Import center, manpower plan, payslip store, offline layer (PIN, cache, queue, offline punch), employee tracking (shift window per employee, steps, Admin only, nightly 90-day clean-up), phone layout, selfie + GPS punch, punch-location approval (WF-033, request from the punch screen, today / days / permanent), fingerprint unlock, compact KPI cards on the phone.

## 1. Android app: agreed, not built
1. Tracking while the app is closed: today it records only while the app process is alive (minimised is fine, swiped away or never opened is not). Needs a native Android service, or at least a "shift started, no signal" alert for Admin. Test first on Kabir's phone: minimised, screen off, swiped away.
2. Guard rounds with QR stickers (the GPS route is the proof; a missed round alerts the supervisor and counts in KPI).
3. Tracking link to New Clients visits ("visit at 11:20, 30 m from the client").
4. Push notifications.
5. Selfie punch gaps: selfie is not sent when offline; no fake-GPS flag; no automatic 90-day delete of selfies; no page for a manager to see the team's selfies.
6. Offline part C: leave, expense and manager approvals offline (the queue covers it, but it was never tested).
7. Employee 360: a "Punch location: Approved" pill. Admin must set the map point of each branch (Surat Branch has none yet).
8. Phone polish page by page (cards show only the first 4 columns).
9. Step 5 security review, Step 6 Play Store (the user pays the $25 account; release signing key; listing), Step 7 after launch.
10. New Clients: camera-only photo in the app. Daily Surveillance filled from the guard's phone.
11. Needs the user's check: Kabir's punch with the new approval flow, steps and fingerprint on the new APK.

## 2. Modules discussed, not built
1. Daily Surveillance (hourly rounds, duty handover, gate register, incidents, KPI link, summary in Running Sites). Open: QR or GPS+photo, gate register in the app, handover checklist.
2. Monthly client feedback (per deployed employee and overall service, linked to KPI). Open: stars or good/OK/bad, questions per designation, what counts if not filled.
3. Client reports: attendance export in the client's own format (the user will give the format); monthly merged client report.
4. Client portal part 2 leftovers: OTP login, guard photo, Feedback tab, client reply on a ticket.
5. Video meetings (waiting for the user's choice: link only / video API / Jitsi).
6. Platform billing assumptions to confirm (next-cycle bill, overdue only red, PDF only).
7. New Clients open questions: minimum rate card with approval for a lower rate, agreement template, e-sign or print-scan, requirement per site.
8. Inactive clients: hide or a "Closed" tab.

## 3. Go-live
CA checks payroll rates (PF, ESIC, PT, TDS); change demo passwords; Supabase "Leaked password protection"; SMS/WhatsApp provider (DLT) for first passwords and OTP (sending not built); KPI month-end freeze.

## 4. Older "not built" lists (see section F below)
Leave (half day, balance-first, sandwich across month end, encashment at exit), night shifts and lunch punches, eSSL biometric, TDS / Form 16 / bonus / loan request / challan, employee code rules, analytics (custom dashboards, scheduled reports, real PDF), Cockpit "coming soon" actions, assets (transfer, entitlement, bill upload), travel levels, Today's Challenge live count.

## 5. Small leftovers
12 automatic warning letters not touched; payslip store live check never reported; Payments "..." menu, advances in the bank file, Reassign for advances, a My Space item for uniform request, Father's name and Pay group columns.

---

# Pending work: discussed but not built (11 Dec 2026)

This list comes from the whole chat and the docs (`points-to-discuss.md`, `GO-LIVE-CHECKLIST.md`, `docs/discussion/*.md`). Built work is not listed. Nothing here gets built until the user says so; a mockup comes first.

## A. Android app phase (build with the Android app)

### A1. GPS tracking of employees (most important, user's words)
- **What the user wants:**
  - Admin turns tracking On or Off per employee.
  - The route keeps recording when the app is closed or the internet is off.
  - Day report: where the person went, km, steps, stops.
  - Used for field staff and for guards' night rounds of a site.
- **Security (the user's rule):** no employee can see this data. Only people Admin gives access to can see it. This is a rights-only page, and the server (RLS) blocks everyone else, the employee too.
- **How it will be built:**
  - Capacitor Android app, made from the same web app.
  - Background location as a foreground service (fixed notification "Tracking on").
  - A point every 1 to 5 minutes, or every 50 to 100 m; kept on the phone and sent when the internet is back.
  - Step counter from the phone's step sensor.
  - Optional: tracking only during shift hours.
- **Screens:**
  - Live map of the people being tracked.
  - Day report: route on the map, km, steps, stops over 10 minutes, GPS-off or phone-off gaps, first and last point.
  - Link to New Clients visits ("visit at 11:20, 30 m from the client").
- **Guard rounds:** QR stickers at checkpoints. The guard scans on the round; the GPS route is the proof. A missed round alerts the supervisor and counts in the KPI (ties in with Daily Surveillance, part C2).
- **DPDP Act:** a consent screen in the app ("your location is recorded during duty"), and an "On" sign while tracking.
- **Cost:**
  - Google Play: $25 one time.
  - Apple: $99 a year, only if iPhone is needed (later).
  - Plugins: free.
  - Map: OpenStreetMap is free; Google Maps has a free monthly quota.
  - Supabase: maybe the Pro plan, $25 a month, when the data grows.
- **Questions for the user when we start:**
  1. How many field staff, and are they all on Android?
  2. Track only in shift hours, or 24 hours?
  3. Play Store, or an APK file given directly?

### A2. Other things that wait for the app
- Mobile push notifications. The web app works on the phone browser, but there is no app yet.
- New Clients: a real camera-only photo. The web version only checks the photo's time (no photo older than 15 minutes); an app can open the camera directly.
- Daily Surveillance rounds, handover and gate register filled from the guard's phone (C2).

## B. Waiting for the user's decision

1. **Video meetings (like Meet, Teams, Zoom).**
   - Options:
     - A: meeting link only.
     - B: a video API service (recommended).
     - C: self-hosted Jitsi.
   - Waiting for the user's choice.
2. **Platform billing, assumptions to confirm** (`platform-billing.md`):
   - The extra employees' bill goes in the next cycle.
   - Overdue only shows red in the console: no reminder, no suspension.
   - The invoice is a PDF only; the client's Admin does not see it in the app.
3. **New Clients open questions** (`crm-sales.md`):
   - Minimum rate card, with the branch manager's approval for a lower rate.
   - Agreement template in Core Setting.
   - Signature: print-scan or e-sign.
   - Requirement per site when a client has many sites.
4. **Running Sites open questions** (`client-live.md`):
   - Strength and bill per site, and strength and rate per designation: decided and built on 12 Dec 2026 (Sites).
   - Inactive clients: hide them, or show them in a "Closed" tab.
5. **Cockpit and other older items marked "waiting for review"** in `points-to-discuss.md`. These are built and need the user's check, not new work.

## C. Modules discussed, not built (notes only)

1. **Running Sites: attendance export in the client's format.** The user will give the format. There is no export yet.
2. **Running Sites: monthly client report.** One file that merges daily reporting, supervisor visits, training and site surveillance. The user said "aage aur discuss karege".
3. **Client portal, part 2:** built on 12 Dec 2026 (`client-portal.md`). Still open: OTP login, guard photo, the Feedback tab (waits for item 4), a reply from the client on a ticket.
4. **Monthly client feedback** (`client-feedback.md`).
   - The client fills it every month: feedback on each deployed employee, and on the overall service. It is linked to KPIs by designation.
   - Open questions: stars or good/OK/bad, questions per designation, what counts if the client does not fill it, and whose KPI the service feedback goes to.
5. **Daily Surveillance** (`daily-surveillance.md`).
   - Hourly rounds, duty handover, entry-gate register, and later incident reports. Linked to KPIs, with a summary in Running Sites.
   - Open questions: QR or GPS+photo as proof, the gate register in the app or only counts, the handover checklist.
6. **Open Positions in My Space:** built on 11 Dec 2026 (`open-positions.md`).

## D. Small fixes (quick)

1. Done (11 Dec 2026): the audit log writes "New Clients" and "Running Sites"; old entries show under the new names too.
2. Done (11 Dec 2026): the Admin/HR header fits a 390 px and a 360 px phone; logout is no longer cut off.

## E. Go-live checklist, still open (`GO-LIVE-CHECKLIST.md`)

1. CA checks the payroll rates (PF, ESIC, PT, TDS).
2. Change the demo passwords (E001–E004, E018, platform admin).
3. Supabase: turn on "Leaked password protection".
4. Decide the SMS or WhatsApp provider for first passwords, OTP and forgot password (DLT registration in India). Email, SMS and WhatsApp sending is not built.
5. KPI month-end freeze: still to decide.

## F. Older lists: items marked "not built" (`points-to-discuss.md`)

- **Leave:** half-day leave, the leave-balance-first option, sandwich across month end, and encashment at exit (final settlement).
- **Attendance:**
  - Night shifts and lunch punches.
  - A punch on an approved leave day is only listed.
  - eSSL biometric real connection: needs the vendor API, a sample file and a real server for the Bridge.
- **Payroll:**
  - TDS (old/new regime, investment proofs, Form 16, 24Q): the plan is agreed.
  - Bonus Act wage ceiling and yearly bonus.
  - Loan request.
  - Generate challan.
- **Employee code:** a code by branch or division, and a code reset every year.
- **Analytics:**
  - Custom dashboard builder.
  - Scheduled reports.
  - Real PDF.
  - Analytics for Stock, Library and Business data.
- **Cockpit "coming soon" actions:**
  - Goals and 360 feedback.
  - Invite to the app.
  - Share letters and documents.
- **Engagement:**
  - Notices and polls by managers.
  - Employee changes their own address (state, district, city).
- **Assets:**
  - Employee-to-employee transfer.
  - Entitlement by designation.
  - Bill or photo upload.
- **Travel:** the file's levels (E1–E7…) are not in the ERP; Sunday or holiday trip days give no automatic extra pay.
- **Today's Challenge:** a live count from the billing software.
- **Evidence KPIs:** coverage per division, video proof, a target quantity for refilling, real photo storage in a few KPI screens.
- **Audits:** monthly audit tasks are not created automatically.
- **Rewards:** cash or voucher value, a past-winner badge, a certificate PDF.
- **Game view:** badges chosen by the client, badge history.
- **Themes:** the decorative art from the mockups (Warli border and the others).

## G. Limitations to know (built, but with a limit)

- **New Clients:** the daily summary and overdue reminders run only when someone opens the New Clients page or runs the Scheduler. For a manager to see their team, reporting and functional manager mapping must be filled in live.
- **Not tested on a real phone:** GPS and camera in New Clients, and the Excel export (blocked in the test setup).

## Simplify the ERP (plan: docs/discussion/mockup-simplify.html)
- Step 1 done: no ready-made access profiles (only Admin, HR, Manager, Employee; old unused templates are removed when Admin/HR opens Access profiles). Core Setting › Automation split into **Users and access** (Rights by level, Access profiles, Who has what) and **Approvals** (Approver roles, Approval steps, Steps for each request). Automatic tasks moved to Notifications.
- Step 2 done (app/simplify.js):
  - **Import center** (Administration menu) has every Excel import in tabs: Organization, Employees and data (employee bulk upload, personal details, assets, leave balance, daily attendance), Machine punches, KPI reports. Gone from Cockpit › Imports, Core Setting › Organization › Import from Excel and Integration › Punch log.
  - Module setup only in Core Setting: Training setup now has General, Course categories, Course rights, Review templates, Induction template (Training › Setup (once) is gone for Admin/HR). Recruitment setup has Recruiters + Open Positions. Templates group split: My Assignment setup (Daily work, Alteration, Stock audit), Exit setup (Exit interview), Greetings → Notifications.
  - CRM › Feedback form stays in CRM: it is where staff fill the customer feedback, not setup.
  - Imports that belong to one screen stay there (incentive sheet in Payroll, salary structure grid, manpower plan, weekly-off roster).
- Step 3 done (app/simplify.js, second part):
  - Engagement tabs: Notice board (with Birthdays and anniversaries), Polls, Surveys, Recognition, Letters and orders. Surveys and Recognition are gone from PMS; the old second poll list of PMS (POLLS) is no longer shown and makes no Inbox task.
  - Analytics is a tab of the Dashboard (menu item gone). Cockpit is now **Employee 360**: Search and Requests (profile change requests). Actions and Insights are gone (same as My work / search box, Inbox and Analytics).
  - Reports page shows the Recruitment summary, Training division participation and Library documents summary above the module's reports; those tabs are gone from the module pages. Expense › Register stays in Expense (working register of Accounts, given by access profile too). Training › history stays (employees see their own).
  - Names: Late-entry window (was Month close in Rules), Close PMS month, Holiday names, Holiday calendar. Workforce › Organization structure has a link to Core Setting › Organization.
  - Bug fixed: PMS/Engagement "+ New survey" did nothing because System maintenance used the same button name (data-svnew → data-smnew).
- No old users yet, so no links are kept at the old places.


## Native tracking (done 20 Dec 2026)
App-closed tracking built (Java service MhrTrack, SQL docs/sql/tracking_native.sql, Admin status + Block punch-in). Needs real-phone test: minimised, screen off, swiped away; OEM battery killers show as No signal. Server does not enforce the punch block; the app gate does.

Tracking page (Admin only, trkmon.js): KPI cards, Needs attention list with what-to-do, details per person/day, live map. Setup stays in Core Setting > Tracking (GPS).
