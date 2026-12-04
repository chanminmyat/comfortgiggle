# Developer publish checklist — Comfort Giggles international launch (Chan)
## P0 — contradictions to fix with the policy publish
1. Checkout Zelle-only vs policies naming card/Wise/ACH: publish payment lists only for methods live at checkout. Card claims publish only after US card checkout + test transaction pass. Remove ACH claims until live. Remove cart "No online payment required" line (copy File 08F).
2. Add country capture: billing + delivery country selectors; country-correct address forms (US State/ZIP, CA Province/Postal A1A 1A1, UK County optional/Postcode, AU Suburb/State/4-digit, DE PLZ+City, NL/BE no state); block unsupported delivery countries politely. Sydney-as-free-text must become impossible.
3. Tax/duties line at cart+checkout with currency codes everywhere (kill bare $); DDP/DAP label per order.
4. Shipping method selector (US Standard/Express; international per market) with estimates; free-shipping threshold exactly $50.00 tested (free at $50.00 or more).
5. Catalogue truth fixes: net weight per size (resolve 8oz vs 9oz/255g), burn time per size, custom list price = configurator price, wax melts/gift sets claims (remove or add products), review counts (real review text or remove counts), About "curated via partners" vs hand-poured claims aligned with Supplier policy truth.
6. Sitemap rebuild (live routes only, include all policies + products); create /policies index page; account icon → real account page or remove icon + account Terms language.
7. Cookie banner live (accept/reject equal, block non-essential until consent, footer Cookie settings); newsletter consent + double opt-in.

## P1 — publish policies + copy
8. Publish Files 01–07 to their URLs; retitle Clear Pricing → Payment & Pricing + /payment-policy redirect; publish withdrawal form /withdrawal-form; publish consequential clauses (File 11) incl. new Accessibility + DPA pages + /policies index.
9. Footer/contact/product/cart/checkout/FAQ copy per File 08 (completes TASK-2026-00174 footer items with corrected payments). Product pages: safety warnings, allergen/CLP info, net weight, shipping/returns summary. Custom page: proof step, production time, personalization acknowledgement checkbox.
10. Labels/packaging (ops, coordinate with Christopher/suppliers): ASTM F2058 warnings + FPLA net quantity (US); EN 15494 + CLP per scent + GPSR manufacturer/EU operator + batch (EU); GB CLP + BS EN 15494 (GB; NI = EU rules); bilingual EN/FR (CA); lead-free wick evidence (AU/US). Batch numbers on orders for traceability/recall.

## P2 — checkout engines
11. Payment routing by billing country: card only US billing (USD, descriptor COMFORT GIGGLES, marks US-only); non-US = customer-sent transfer (AU BSB/EU SEPA/UK Faster/CA [CONFIRM]) with instructions page/email, Awaiting-payment status, receipt matching, 7-day expiry + reminder; Zelle US-only with recipient/memo instructions. Fraud holds for billing≠delivery.
12. Fixed price lists USD/CAD/GBP/AUD/EUR + market selector; shipping/tax/duties engines per market (UK VAT ≤£135, EU IOSS ≤€150 + duty/handling, AU GST, CA GST/HST/QST/PST, US nexus) — enable market only when its route is configured.
13. Confirmation-email pre-contract pack (summary, estimate, policy copies/links, withdrawal link EU/UK, safety warnings, batch). Heat-hold dispatch flag + customer email.

## P3 — test orders (evidence screenshots for Christopher)
- US/US card: marks, descriptor, USD, tax line, $50 free-shipping edge, confirmation pack.
- US-billing/AU-delivery: card shown USD, AU shipping/duties applied.
- AU/EU/UK/CA billing: card hidden, correct transfer instructions + currency, DDP/DAP label.
- Custom candle: proof flow, personalization checkbox blocks without acknowledgement, spelling echo.
- Withdrawal form submit + confirmation email; cookie reject blocks analytics; damaged-item photo flow.
- Sitemap validates; footer links all 200; mobile checkout pass.

Launch gates: card tested before card claims · CLP/GPSR + EU operator before EU sales · bilingual labels before CA sales · tax route per market · Christopher approves each market launch.
