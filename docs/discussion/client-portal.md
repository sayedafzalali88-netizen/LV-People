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

## Part 2: portal users and the client screen (waiting for the go-ahead)
- **Portal users tab on the client.** HR or the FO adds users.
  - Role: Client Admin (all sites) or Site Head (chosen sites).
  - Login ID: company code + mobile.
  - The first password is shown once and must be changed at the first sign-in.
  - The tab also shows "sees bills", last login and status.
- **Security.** A client login can never read ERP data directly; the database (RLS) blocks it. One server function returns only that client's own sites:
  - It returns: guard name, post, photo, start date, attendance, bills, and the FO's and supervisor's numbers.
  - It never returns: salary, guard mobile, Aadhaar, or another client's data.
- **Client screen.** Tabs: Dashboard (present per site), Guards on site, Attendance, Bills and payments, Requests, Feedback.
  - On a phone, a Site Head sees their own site.
