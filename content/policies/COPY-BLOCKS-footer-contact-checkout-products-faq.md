# Footer, contact, checkout, product and FAQ copy — exact blocks for Chan
> Developer notes: Footer currently shows no identity/payments/descriptor. TASK-2026-00174 footer items are completed by Section A with corrected payments (no ACH claim; card marks only with US-billing qualifier and only after card checkout is live+tested).

## A. Footer (every page)
> **Comfort Giggles LLC**
> 8 The Green, Suite B, Dover, DE 19901, United States
> support@comfortgiggles.com · 1-888-554-4521
> Mon–Sat 9:00 AM–6:00 PM ET (phone & email) · Sun email only
> Prices in USD / CAD / GBP / AUD / EUR by market. Card payments (American clients only) appear as **COMFORT GIGGLES**.
> Accepted payments: American clients — Visa · Mastercard · American Express · Discover, Zelle, USD bank transfer. All other countries — bank transfer you send in AUD/EUR/GBP/CAD (see Payment & Pricing Policy).
> © [year] Comfort Giggles LLC. All rights reserved.

Footer links — Quick Links: Shop / Our Story / Contact / FAQ. Customer Care: Shipping & Delivery · Returns & Exchanges · Cancellation Policy · Payment & Pricing · Supplier & Fulfillment · Terms & Conditions · Privacy Policy · Cookie Policy · Cookie settings · Withdraw from contract here · Security · Disputes & Chargebacks · Anti-Fraud · Anti-Money Laundering · Record Retention · Accessibility · Policies (index).
Card marks: footer qualified "American clients only"; checkout only when billing country = US. Top bar: "FREE US SHIPPING ON ORDERS $50 OR MORE" [CONFIRM international thresholds wording per market].

## B. Contact page header
> **Contact Comfort Giggles LLC** — 8 The Green, Suite B, Dover, DE 19901, United States · support@comfortgiggles.com · 1-888-554-4521 · Mon–Sat 9:00 AM–6:00 PM ET (phone & email), Sun email only. We aim to respond within 1 business day. For order questions include your order number; for damaged candles include photos.

## C. FAQ replacements (align numbers with policies)
1. *How long is delivery?* — "US: processing 3–5 business days + Standard transit 3–7 (Express 1–3). International estimates are shown at checkout for your country. Custom candles add production time after proof approval."
2. *Shipping costs?* — "US Standard $30 flat, free on orders $50 or more; Express $49.95. International costs and duties treatment (DDP/DAP) are shown at checkout before you pay."
3. *How do I pay outside the US?* — "By bank transfer you send from your bank in AUD/EUR/GBP/CAD using your order number as reference. Card payments are for American (US billing) clients only."
4. *Returns?* — "30 days for unburned, unused candles in original packaging. EU/UK customers have a 14-day withdrawal right (personalized custom candles excluded — see policy). Damaged/faulty? Contact us within 7 days with photos; we replace or refund and never ask you to return broken glass."
5. *Which scent?* — scent guidance + allergen note: "Check allergen information on the product page/label if you have fragrance sensitivities."
6. *Candle care?* — "Trim wick to ¼ inch (6mm), burn max 4 hours, stop at ½ inch wax, never leave unattended, keep away from children/pets/flammables."

## D. Market selector (header)
Label: `Market: United States (USD) ▾` — United States (USD), Canada (CAD), United Kingdom (GBP), Australia (AUD), European Union (EUR). Helper: "Prices, shipping and payment methods update for your market. Card payments are for American (US billing) clients only; every other country pays by bank transfer you send."

## E. Product pages (every candle)
Add blocks: net weight (oz + g) per size [fix 8oz vs 9oz conflict — state true fill weight], burn time per size, ingredients (soy wax, fragrance, wick type), allergen/CLP statement per scent [EU/UK], safety warnings (ASTM F2058 three messages + trim/max-burn/stop-at-½-inch + hot jar), shipping/returns summary ("Ships in 3–5 business days · 30-day returns on unburned candles · duties treatment shown at checkout"), heat note ("Soy wax may soften in hot transit — see Shipping Policy"), review section (real reviews with text or remove counts), gift option [CONFIRM].
Custom candle page adds: "Personalized with your message (100 characters) — please check spelling. We email a proof before production [CONFIRM]. Personalized candles cannot be returned for change of mind (EU/UK withdrawal exception); faulty or wrongly printed candles are always remedied." + production time + content rules note. Fix list price to match configurator (from $55.00 as configured [CONFIRM base]).

## F. Cart and checkout
Cart note (replace "No online payment required"): > "Secure checkout. American clients pay by card, Zelle or USD transfer. All other countries pay by bank transfer you send — instructions with your order-number reference appear after ordering; we confirm receipt by email before dispatch."
Checkout structure: billing country + delivery country selectors (separate addresses, "delivery same as billing" unchecked by default for international clarity [CONFIRM default]), country-correct address fields, shipping method selector with estimates, tax/duties line with DDP/DAP label, currency code on every amount.
Payment helper: > "Card payments are for American clients only (US billing country; USD via [processor], descriptor COMFORT GIGGLES). Every other country pays by bank transfer that you send from your bank in the currency shown. We never debit your bank account."
Card option (US billing only): Visa/Mastercard/Amex/Discover marks + "Charged in USD · COMFORT GIGGLES". Zelle (US only): "Pay to Comfort Giggles LLC [CONFIRM enrolment] — memo: your order number. Instructions after ordering." Transfer options by billing currency with "You send this transfer from your bank" wording.
Consent: Terms checkbox (unchecked, required; links Terms/Privacy/Refund/Shipping/Payment & Pricing). SMS checkbox (unchecked, optional, separate): "I agree to receive text messages from Comfort Giggles LLC about my order, including payment links, shipping updates and support. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase. See Privacy Policy and Terms." Custom candle: personalization acknowledgement checkbox (unchecked, required for custom): "I understand this candle is personalized with my message, I have checked spelling, and change-of-mind returns/withdrawal do not apply to personalized candles (faulty items still remedied)."
Confirmation page/email pack: order summary, payment instructions (transfer) or card confirmation, delivery estimate, policy copies/links, withdrawal form link (EU/UK), safety warnings, batch number [EU/UK traceability], contact block.

## G. Bank-transfer instruction email
Subject: "Comfort Giggles order [ORDER] — please send your bank transfer"
Body: amount + currency, account name Comfort Giggles LLC, local details [BSB/IBAN/sort/CAD], reference = order number, "send from an account in your name; we confirm receipt by email and then prepare your candles. Unpaid orders expire in 7 days." + safety/returns links + contact.

## H. Newsletter (footer)
"Get new scents and offers from Comfort Giggles LLC. Optional — unsubscribe anytime." + consent checkbox/double opt-in per market; privacy notice link beside form.
