# Running Sites: attendance, billing and payments (Dec 2026)

Agreed from the mockup, with all four suggestions:

1. Attendance comes from Time Office (biometric / app punch) for the days a guard is mapped to the client. Where there is no machine the field officer marks P or A (a click on the day, or "Today's attendance" on the phone; the location is saved).
2. A relief guard who covers someone's off or absence adds a duty (R).
3. Extra duty the client asked for (X) is billed at the same rate when the client setting "Bill extra duty" is Yes.
4. Invoice number: CODE/BRANCH/FY/0001, one series per branch and financial year, given at approval.

Flow: the field officer submits the month, HR locks it, the bill is made from the locked numbers (Draft → Approved → Sent → Paid).
A day counts at most the strength. Duty done = sum over the days of min(strength, guards present + relief).
Bill = contract (strength × rate, pro-rata when billing starts in the month) − short duty × rate ÷ divisor + extra duty × rate ÷ divisor; GST 18% (CGST+SGST or IGST); TDS the client cuts.
Unlocking a month with an approved or sent bill keeps it as "replaced"; the next lock makes a new version with the same number, and the payments move to it.
Payments go to the oldest bills first; the rest is an advance. Sent bills past the due date remind the field officer and HR.

New client settings: bill extra duty, payment terms, billing from, short code, client GSTIN, GST type, divisor 26, TDS 1% / 2%.
New in Core Setting → General: our GSTIN and bank details (shown on invoices).

Server: the field officer's marks (CLDUTY) and the "submitted" mark (CLMON) need server/site_attendance_save.sql. Bills and payments are HR only.

## Sites (12 Dec 2026)
- A client has sites; a site has posts (designation, strength, rate). Everything above is counted slot by slot (a slot is a post on a site), inside the days the site runs (its start date to its last day).
- Duty done of a slot = sum over the days of min(post strength, guards of that post present + relief on that post). Short = needed − done, added over the slots.
- A guard counts on the post he is mapped to (chosen at mapping; by default the post of his designation, else the first post). Relief and extra duty are added with a site and a post.
- Bill lines: one line per post of each site: contract (strength × rate, pro-rata by the site's days), short × rate ÷ divisor, extra × rate ÷ divisor. The rate is the post's rate at the time the bill is made.
- Client setting "Bill": one bill with site-wise lines (default), or a separate bill for each site (own number, total and annexure). The month is still locked once for the whole client.
- A month locked before sites keeps working: it bills as one line at the client's rate.
