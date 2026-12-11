# New Clients: field officer page (My Clients + My Follow-ups)

Asked: two tabs on New Clients. My Clients lists every company the field officer visited (newest visit first) with "Add new client";
My Follow-ups lists follow-ups by date with their status. Every visit has the GPS location and a photo.

## How it works
- **Add new client** (step 1): the location of the company is recorded first (needed). Details in four parts: company (name, type,
  area, full address, pincode, GSTIN), who you met (name, designation, mobile, email, decision maker, HR / accounts number),
  security there now (agency, guards, their rate, agency contract end, the problem now), what they need (male, female, supervisor,
  gunman, shift, from when). Then the result (follow-up / interested / not interested), lead (hot, warm, cold), how it came,
  what was said and the next follow-up date.
- **Step 2**: a selfie or a photo of the building at the site. The photo is stamped with the location, date, time, company and
  the field officer's name. A photo older than 15 minutes is refused. No photo, no visit.
- **My Follow-ups**: Overdue, Today, Coming up, Done (30 days), Date moved (30 days). Each pending one has Start visit and Move date.
- **Follow-up visit**: no client details again. Location (matched with the client's place), photo, what the client said, and
  what next: follow-up goes on (next date), interested (to quotation), not interested (reason).
- **Move date**: reason and new date. Counted as "date moved", not a visit. Moved more than 2 times: the field officer's manager and HR get a notice.
- **Client page**: path Visit → Follow-up → Interested → Quotation → Final → Deployment date → Running Site. "Details for the quotation"
  comes from the visit; what is missing (GSTIN, billing address, HR number) shows in red and "Change details" fills it.
  After the agreement is signed the deployment date is given and the client goes to the Running Sites of the same field officer
  (strength, rate, start date, GSTIN and address go with it).
- HR, admin and branch managers see the same lists as "Clients" and "Follow-ups" for all field officers (a field officer filter),
  plus the Branch manager and Pipeline tabs. Branch manager table has "Far from client" and "Moved 3+ times".

## The four suggestions
1. Location match: a follow-up more than 300 m from the place of the first visit is marked red; the manager gets a notice.
2. Photo stamp and camera only (old photos refused).
3. Agency contract end: on the 1st of the month before it ends a follow-up is made by itself (a lost client opens again) and the field officer gets a notice.
4. Duplicate: while typing the company, mobile or GSTIN, a company already in someone's list is shown.

Also: overdue follow-ups send one reminder a day to the field officer. The note at the top of New Clients and Running Sites now says "Live" (their data was already saved).

## Manager view (added)
- Who sees a field officer's clients: the field officer, his reporting manager and functional manager and their managers (all levels,
  from the employee master), HR and admin, and anyone given New Clients in an access profile (as far as its scope). The role
  "manager" no longer sees the whole branch by itself; the mapping decides. A manager gets the module by himself when someone in his team has a client or a site.
- Team report (in place of the Branch manager tab): today, this week, this month, last month or dates. One row per field officer:
  visits, new clients, follow-ups done, overdue now, date moved, far from client, interested, quotation, sites made, last visit.
  A name opens that person's clients; a red overdue number opens those follow-ups.
- "All my team" dropdown on Clients and Follow-ups lists only the people the viewer can see.
- Client page: a summary (visits, first and last visit, days since a visit, date moved, far from client, overdue, quotations) and the manager names.
- Suggestions: a morning notice to each reporting and functional manager with the team's day before (opens Team report);
  a note on the client record (the field officer gets a notice; shown as "Manager note"); Excel of the Team report and of the client list.
- Pipeline shows only the clients the viewer can see.
