# Open Positions (My Space)

Mockup: https://claude.ai/artifact/D4g7SGAUxF4VViZm9XfxrN

## Decisions (11 Dec 2026)
1. An employee can say "I'm interested" and apply for a vacancy themselves.
2. The salary range is shown (not hidden).
3. The referral bonus amount and the days of service before it is paid are set in Core Setting.
4. Every open vacancy shows by default; HR can hide one.

## How it works (code: `app/openpos.js`)
- **Where:** My Space › Company › Open Positions, plus an "Open Positions" tile on My Space. The page is not a separate menu row. It is off when the Recruitment module is off, or when "Show Open Positions in My Space" is off.
- **Who sees it:** every role except platform.
  - Employees see open vacancies that are not hidden.
  - HR/Admin, and anyone with the Recruitment "manage" right, also see hidden ones, with a Hide/Show button.
- **Card:** post, branch, openings, level, opened date, the salary range a month, and the first line of the JD. Buttons: View JD, Refer someone, I'm interested.
- **Salary range:**
  - If HR typed a range on the vacancy (Core Setting), that range is used.
  - Otherwise it comes from the salary structure of the post, from the vacancy's level to the next level.
  - If there is no structure, it says "as per discussion".
- **Refer someone:** opens the existing Recruitment referral form with the vacancy already chosen. Hidden vacancies are taken out of the list for employees.
- **I'm interested:**
  - Allowed only when the setting is on, the person has the minimum service (default 6 months, from the joining date), has not applied already, and the vacancy is not their own post and branch.
  - It saves an `OPINT` record and notifies the recruiter and HR. The reporting manager also gets a notice.
  - When HR next opens the app, it becomes a Recruitment candidate with source "Internal" (`intEmp` = the employee).
- **My referrals and applications:** the employee's own referrals and applications with their stage, and the referral bonus status.
- **New vacancy notice:** a bell notice goes to every active employee once per vacancy, for vacancies opened in the last 7 days. Older ones are marked and not announced.
- **Referral bonus:**
  - It falls due when a referred candidate (source Referral) has joined, both people are still active, and the set days from the joining date are over.
  - HR then gets a notice and an approve/reject card on the page.
  - On approval: an approved payroll addition "Referral bonus" for the referrer in the open payroll month (`ADJ`), and a notice to the referrer.
  - On rejection: a reason is required, and the referrer is told.
- **Core Setting › Recruitment setup › Open Positions:**
  - Switches: module on/off, bell notice, "I'm interested", salary range.
  - Values: minimum service in months, referral bonus in ₹ (0 = none), days of service before the bonus.
  - Per open vacancy: salary range override, and show to employees.

## Stores and server
- `OPS` (settings, HR), `OPINT` (internal applications, written by the employee), `OPBON` (bonus, HR). Hide flag and salary range are on the vacancy (`RC.vac`: `opHide`, `opMin`, `opMax`, `opAnn`).
- `server/open_positions.sql` adds `OPINT` to the stores employees may write. Without it, an employee's "I'm interested" is not saved on the server.
- Notices an employee sends to someone else (internal application, and the New Clients far-visit, moved-date and note notices) are marked with the sender (`poster`), so the live sync saves them.
