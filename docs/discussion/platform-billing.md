# Platform console: client details aur billing

Mockup: https://claude.ai/artifact/1KkoXLFjjcHRjyQS3k9bVU

## Faisle (10 Dec 2026)
- **Client details:** Clients (live) page par har client ke saamne "Details" button. Is window me 5 tab hain:
  - Company & GST: legal naam, GSTIN, PAN, state, address, PIN.
  - Contact: contact person, mobile, email, agreement signer.
  - Plan: plan sirf dikhta hai; billing start ki tareekh badal sakte hain.
  - Modules & admins: modules, admin list aur password reset.
  - Bills: us client ke invoice.
- **Details kahan se:** client ki enquiry se apne aap aati hain aur pehli baar save karne par `clients.profile` me rakhi jaati hain. GSTIN ya address khaali ho to "Details missing" dikhta hai.
- **Billing ke niyam:**
  - Har cycle ka bill accepted quotation se banta hai: cycle ki base fee, pichhli cycle ke peak employees me se limit ke upar wale × rate × mahine, aur pehle invoice me setup charge.
  - GST: ek hi state me CGST + SGST, alag state me IGST.
  - Draft apne aap ganana se banta hai aur save nahi hota. **SaaS owner dekh kar Issue karta hai**, tabhi number lagta hai.
  - Number ka format `PREFIX/26-27/0001` hai. Prefix "Our details" me rakha jaata hai, 5 akshar tak.
- **Payment aur cancel:**
  - Payment entry me rakam, tareekh, mode, UTR aur client ka TDS. Thoda payment mile to Part paid, due date nikal jaye to Overdue.
  - App ke bahar bana bill "skip" kiya ja sakta hai, kaaran ke saath.
  - Cancel karne par number dobara kabhi istemal nahi hota, aur wo cycle phir se bill ke liye aa jaati hai. Jis invoice par payment hai, wo cancel nahi hota.
- **Billing start:** trial khatam hone ke agle din se. Trial na ho to quotation accept hone ki tareekh se. Client ke Details → Plan me badal sakte hain.
- **Peak:** employees ki joining tareekh aur last working day se, din-wise.

## Abhi ke liye maan liya (user se pakka karna hai)
- Extra employees ka bill agli cycle me jaata hai.
- Overdue par sirf console me laal dikhega. Na apne aap reminder jaata hai, na account suspend hota hai.
- Invoice sirf PDF me hai; client ke Admin ko app me nahi dikhta.

## Code
- `app/platbill.js`: Billing page aur client details window.
- `server/platform_billing.sql`:
  - `clients.profile` column.
  - `platform_invoices` aur `platform_payments` tables.
  - RPC `platform_issue_invoice`, `platform_skip_cycle`, `platform_cancel_invoice`.
