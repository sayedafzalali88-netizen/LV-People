---
name: mirrorhr-app-ui-ux
description: Design and review the Mirror-HR phone app (Android) for a clean, fast, easy-to-use look. Use whenever a screen, flow, menu, form, colour, icon or empty state of the mobile app or the phone view of the ERP is being designed, changed or reviewed.
---

# Mirror-HR phone app: UI and UX rules

Users are guards, store staff, managers and HR on mid-range Android phones, often one-handed, outdoors, in Hindi or English. The owner is not a developer: explain every choice in plain Hinglish and show a mockup (PNG) before building.

## Look and feel
- One brand: the existing teal/gold of the ERP (`--teal`, `--gold` tokens in `app/index.html`). Reuse the tokens; never invent new hex values.
- Light and dark mode both; background is always set explicitly.
- Type: system font, body 16px minimum, never below 14px; headings 20-24px. Numbers (amounts, counts) are bold and large.
- Spacing on an 8px grid. Cards with 12-16px radius, one soft shadow. No more than 2 font weights per screen.
- Icons: one outline icon set, 24px, always with a text label in the bottom bar. No emoji as icons in the app chrome.

## Navigation (phone)
- Bottom bar with at most 5 items: Home, Inbox, My Space, Requests, More. Everything else goes under More, grouped as in the ERP menu.
- Top bar: page title, search, notification bell. Back arrow always works (also the Android back button).
- Primary action is one big button at the bottom, thumb-reachable (min height 48px, tap target 48x48 dp).
- Role-based: employee sees only own things; manager adds Team; HR/Admin add the full menu. Hide what the role cannot use; never show a disabled maze.

## Screens
- Home = what needs me today: tasks waiting, today's attendance status, one-tap Punch, payslip ready. Not a dashboard of 20 tiles.
- Lists: card per row, status as a coloured pill with text (never colour alone), newest or most urgent first, pull to refresh, search at top.
- Forms: one question per field, right keyboard (number, phone, date), inline error under the field in words ("Mobile must be 10 digits"), Save disabled until valid, draft kept if the app closes.
- Every list has an empty state: a line of text and the next action button ("No leave yet. Apply leave").
- Confirm only destructive or money actions. Show a toast after save; allow undo where possible.
- Loading: skeleton cards, not spinners over a blank page. Offline: banner "No internet. Showing saved data" and queue writes (punch, request) to send later.

## Language and tone
- Hindi and English switch in one tap, remembered. Short labels, verbs first ("Apply leave", "छुट्टी माँगें"). No jargon; same words as the ERP menus.
- Dates DD/MM/YYYY, money in Indian format (₹ 1,25,000).

## Safety and privacy in the UI
- Salary, PAN, Aadhaar, bank numbers: masked by default, show on tap with a screen-lock check.
- GPS and selfie punch: tell the person why before asking permission; show what is captured.
- Another person's data is never shown to an employee; team data only to the manager.

## Accessibility and performance
- Contrast 4.5:1 or better, text scales with system font size, every image has a label, works with TalkBack.
- First screen under 3 seconds on 4G; images compressed; lists paged.

## Checklist before showing the owner a mockup
1. Does the first screen answer "what do I do now?" in 3 seconds?
2. Is every tap target 48dp and every text 14px or more?
3. Hindi text fits without cutting?
4. Empty, loading, offline and error states drawn?
5. Is anything shown to a role that should not see it?
