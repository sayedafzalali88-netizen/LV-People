# Client portal (Dec 2026)

Mockup: https://claude.ai/artifact/KdeZEKJNpK1h8PaB8R3gTf

## Decided
- It is built inside the same ERP, on the same website and the same data. It is a separate role with its own small screen, not a separate portal.
- A client can have many sites. Each site has its own head, who may log in.
- Bill: one bill for all sites (default) or a separate bill for each site. This is a client setting.
- A Site Head does not see bills unless the Client Admin turns it on.
- Guards' own mobile numbers are never shown. Only the FO's and the supervisor's numbers are shown.
- Login: password now, OTP later.
- Client requests go into the Support Hub as a "Client request" ticket. The ticket goes to the site's FO, escalates by the levels already set, and gets a rating when it closes.

## Part 1: Sites (built 12 Dec 2026)
See section H of [client-live.md](client-live.md) and the "Sites" section of [site-attendance-billing.md](site-attendance-billing.md).

## Part 2: client logins and the client screen (built 12 Dec 2026)

### Running Sites › a client › Client logins (HR, or the client's FO)
- Add a login: name, mobile, role, sites, "sees bills".
  - Client Admin: all sites, always sees bills and payments.
  - Site Head: the chosen sites only. Bills are off unless turned on (by HR or the FO here, or by the Client Admin on the client screen).
- User id = the client's short code (the invoice code) + "-" + mobile, for example `OH-9827033333`. The company code is the same as for employees.
- The first password is made by the app and shown once, with a Copy button. It must be changed at the first sign in. "New password" makes another one.
- Edit: name, role, sites, sees bills, login on/off. Last login and "first password not changed" are shown.
- "See as client" / "See as": HR sees exactly the screen that login will see (built from the ERP's own data with the same code). Nothing can be changed in the preview.
- Sample company: logins are kept in the page only (not saved on the server).

### The client screen (same website, same login page)
- A client login has no employee profile, so it opens its own small screen instead of the ERP.
- Tabs: Dashboard (present today per site, bills, requests, contacts), Guards on site (name, post, since when, today's status and in time), Attendance (month grid, duties needed/done/short/extra, "Locked: these numbers are billed" for a locked month), Bills & payments (invoice and duty sheet open as PDF; payments for the Client Admin), Requests (new request and rating), Site heads (Client Admin turns bills on/off for each Site Head).
- A Site Head sees the bills of the own sites; a bill of the whole client only when the own sites are all the sites.
- No photo yet: the employee record has no photo field. Initials are shown.
- Hindi/English switch, change password, logout. The numbers refresh every 5 minutes.
- Feedback tab: not built; waits for the open questions in [client-feedback.md](client-feedback.md).

### Security
- The database: a client login is not in `profiles`, so every ERP table (employees, attendance, app_store, profiles, clients) gives it 0 rows. Checked on production in a rolled-back test.
- `portal_users` and `portal_requests` cannot be read directly by anyone; only through the server functions in `server/client_portal.sql`.
- The data comes from the `client-portal` server function (`supabase/functions/client-portal/index.ts` + `app/cpcore.js`): only that client and the user's sites. A guard's mobile never leaves the server; rates are only inside the bills the user may see; no salary, Aadhaar or other clients.
- HR and the client's FO add logins (`portal_user_add`); a Client Admin can only turn bills on/off for its own Site Heads (`portal_set_bills`).

### Requests -> Support Hub
- The client sends a request (replace a guard, extra guards, guard late or absent, other) for one of the own sites. At most 20 a day per login.
- The ERP of HR or the FO picks it up (on opening and every few minutes; also in the Scheduler) and makes a ticket: Admin Support › "Client request (from the client screen)", priority High for replace/late.
- Who works on it: the people HR maps to the roles "Client request: site field officer / branch head / HR"; if nobody is mapped: the site's FO (8 h), then the FO's reporting manager (24 h), then HR (48 h).
- The ticket number, status and the resolution go back to the client's screen. The client rates a done request (1 to 5 stars and a note); the rating comes into the ticket and a resolved ticket closes.

### Deploy steps
1. `server/client_portal.sql` on the database (tested in a rolled-back transaction first).
2. Deploy the server function `client-portal` with `verify_jwt` off (it checks the login itself); its files are `supabase/functions/client-portal/index.ts` and a copy of `app/cpcore.js` named `cpcore.js`. Deploy it again whenever cpcore.js changes.
3. The app files (`cpcore.js`, `cportal.js`, and the small changes in `live.js`, `clientlive.js`, `sitebill.js`).

### Later
- OTP login. Photo of the guard. Feedback tab. A reply from the client on a ticket (now the client can only rate and raise a new request).
