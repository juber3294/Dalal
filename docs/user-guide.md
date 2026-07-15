# Digital APMC Platform (Dalal OS) — User Guide

## Kone use karvanu? / Who is this for

Aa app APMC market na **dalal** (commission agent) mate banel che — potana
farmers, buyers, arrivals, sales, ane hisab ek j jagya-e manage karva mate.
Farmer ane Buyer roles login kari shake che, pan atyare full dashboard
experience fakt **Dalal** role mate ready che.

## 1. Account banavu (Sign up)

1. App khol'o (browser ma).
2. "Create a new account" par click karo.
3. Tamaru role pasand karo: **Dalal**, **Farmer**, athva **Buyer**.
4. Dalal hoy to aa mahiti bharo (badhi required che):
   - Full name, mobile number, password
   - Business name (dhanda nu naam)
   - APMC license number
   - APMC name (dhaltar market nu naam, dhaltar. "Jamnagar APMC")
   - City
   - Commission % (default 5%)
5. Farmer hoy to: name, mobile, password, ane village (gaam nu naam) bharo.
6. Buyer hoy to: name, mobile, password, business name, ane business type
   (Hotel / Restaurant / Retail Shop / Wholesaler / Trader) bharo.
7. "Register" dabao. Success thay etle direct dashboard khulse — alag thi
   login karvani jarur nathi.

**Dhyan rakho:** Mobile number ek j vaar register thai shake. Jo "Mobile
number is already registered" error aave to Login screen par jaine login
karo.

## 2. Login karvu

1. Mobile number ane password nakho.
2. "Login" dabao.
3. Sacho mobile/password hoy to sidhu dashboard khulse. Khoto hoy to "Invalid
   credentials" batavse — mobile number ane password ferithi check karo.

## 3. Dashboard (Dalal)

Login pachi aa dekhay:
- **Morning Rush Voice Desk** — Gujarati ma bolo athva type karo (dakhla
  tarike: "Ahmedbhai Dhrol 50 katta dungri") ane "Parse Entry" dabavine
  seedhu arrival entry bani jay. Internet na hoy to "Save Offline" thi
  browser ma save thai jay, pachi sync thai jay.
- **Aaje na aankada** — Today's Arrival, Today's Sales, Pending Payments,
  Active Farmers, Active Buyers, Commission Earned.
- **Farmer Ledger** — dareek farmer nu pending payment, total business, last
  transaction.
- **Buyer CRM / Orders** — buyers na order ni pipeline.
- **Market Rates** — aajna bhaav (min/max/average).
- **WhatsApp Event Queue** — automation mate taiyar thayela events.
- **Receipts/Invoices** — Farmer Receipt, Buyer Invoice, Payment Reminder —
  PDF ane WhatsApp mate ready.

## 4. Sidebar navigation

Dalal mate: Dashboard, Farmers, Arrivals, Sales, Buyers, Rates, WhatsApp.

Farmer/Buyer role mate atyare fakt **Dashboard** ane **Rates** dekhay che
(sidebar automatically role pramane badlay che), pan dashboard body hajuy
Dalal-specific hovathi Farmer/Buyer mate khali/loading j dekhase — aa feature
hajy build nathi thayu.

## 5. Language switch

Top-right ma "ગુજરાતી / English" button thi UI language switch thay che.

## 6. Logout

Top-right corner ma logout icon (⏻) par click karo.

## 7. Common problems

| Problem | Karan | Su karvu |
|---|---|---|
| Login/Signup kaam nathi karto, kai j nathi thatu | API server chalu nathi, athva database connect nathi thayu, athva galat port par frontend chale che (CORS mismatch) | Developer ne `docs/developer-guide.md` check karava kaho |
| Signup pachi dashboard "Loading..." ma j atki jay | Farmer/Buyer/Admin role thi login thayu che — e roles mate dashboard UI hajy nathi banyu | Dalal role thi login/signup karo |
| "Mobile number is already registered" | Aa number thi pehla thi j account che | Login screen par jaine login karo, athva bijo mobile number vaparo |
| "Invalid credentials" | Mobile ya password khotu che | Mobile number ane password ferithi check karo (case-sensitive password) |
