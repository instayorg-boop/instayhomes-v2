# Current Instayhomes site copy audit (codebase, 29 Nov 2026)

Every finding below comes from the repository at /home/user/instayhomes-v2. The "Source" links are repo-relative file paths with line numbers. Strings are quoted exactly. Admin routes (src/routes/admin.*) were left out because students never see them.

## 1. Headlines, subheads, CTAs and microcopy, page by page

### Takeaway
Across the site, one idea gets repeated: browsing is free, and one mobile-money payment ("Instayhomes Plus", from K199, 30 days, no auto-renew) "unlocks" WhatsApp chat with every verified landlord. Almost every surface also carries the line "Covered by Tenant Protection". Headlines are big all-caps statements, often with a red second line. The main CTAs are "Find a room", "Chat with landlord", "Get Instayhomes Plus" / "Pay K___", and "Talk to our team".

### Cited Findings

**Global / meta**
- Root meta description: "Student accommodation near universities in Zambia, from verified landlords you chat with on WhatsApp." — [src/routes/__root.tsx:87](src/routes/__root.tsx)
- Header nav: "How it works", "Pricing", "Guides", "Help", plus "I'm a landlord" — [src/components/site-header.tsx:7](src/components/site-header.tsx), [:48](src/components/site-header.tsx), [:83](src/components/site-header.tsx)
- Signed-out account corner: "Log in" / "Sign up". Signed in, the Plus chip reads "No Plus yet", "Plus · {n} left", "Plus ends in {n}" — [src/components/account-menu.tsx:18-21](src/components/account-menu.tsx), [:68](src/components/account-menu.tsx), [:72](src/components/account-menu.tsx)
- Account menu items: "Account", "Saved homes", "Tenant Protection", "Sign out" — [src/components/account-menu.tsx:101-114](src/components/account-menu.tsx)
- 404 page: "Page not found" / "The page you're looking for doesn't exist or has been moved." / "Go home". Error page: "This page didn't load" / "Something went wrong on our end..." — [src/routes/__root.tsx:23-70](src/routes/__root.tsx)

**Home (src/routes/index.tsx + components)**
- `<title>`: "Student accommodation near universities in Zambia | Instayhomes". Meta description: "...from verified landlords. Unlock and chat with them on WhatsApp." — [src/routes/index.tsx:23](src/routes/index.tsx), [:27](src/routes/index.tsx)
- H1: "Student accommodation near your university". Subhead: "Hostels, boarding houses and student apartments from verified landlords. Unlock and chat with them on WhatsApp." — [src/routes/index.tsx:130-133](src/routes/index.tsx)
- Hero link: "Covered by Tenant Protection" (ShieldCheck icon; it scrolls to the TP section) — [src/routes/index.tsx:138](src/routes/index.tsx)
- Search box placeholder: "Search for your university". When nothing matches: "No university matches "{query}". Try its short name, like UNZA or CBU." — [src/routes/index.tsx:352](src/routes/index.tsx), [:370](src/routes/index.tsx)
- "Continue where you left off" — [src/routes/index.tsx:420](src/routes/index.tsx)
- Section "Search by university" / "Homes close to {n} universities across Zambia." — [src/routes/index.tsx:148-149](src/routes/index.tsx)
- How it works section: "How it works" / "From search to keys in three steps." — [src/components/how-it-works.tsx:196-198](src/components/how-it-works.tsx)
  - Step 1: "Find a verified room near campus" / "Every landlord is checked by our team before their home goes live. Browse for free." — [src/components/how-it-works.tsx:18-19](src/components/how-it-works.tsx)
  - Step 2: "One payment unlocks every landlord" / "Get Instayhomes Plus with MTN MoMo or Airtel Money, from K199, and chat with every verified landlord for 30 days." — [src/components/how-it-works.tsx:24-25](src/components/how-it-works.tsx)
  - Step 2 visual shows a lock icon above "Every landlord unlocked" and the "Instayhomes Plus" / "Assisted" pass — [src/components/how-it-works.tsx:318-353](src/components/how-it-works.tsx)
  - Step 3: "Chat and view on WhatsApp" / "Message the landlord directly, book a viewing, and only pay rent once you've seen it." — [src/components/how-it-works.tsx:30-31](src/components/how-it-works.tsx)
  - Sample chat: "Hi Joseph, I found your boarding house near UNZA on Instayhomes..." — [src/components/how-it-works.tsx:449](src/components/how-it-works.tsx)
- Tenant Protection section: H2 "Tenant Protection" plus the four `protectionPerks` (quoted under Q4) — [src/routes/index.tsx:170-172](src/routes/index.tsx)
- FAQ "Your questions, answered" / "Can't find what you need? Visit the Help Center" — [src/routes/index.tsx:189-192](src/routes/index.tsx). The questions:
  - "Is Instayhomes a rental agency?" → "No. We list homes near universities from landlords we've checked, and connect you with them directly on WhatsApp." — [:43](src/routes/index.tsx)
  - "How does it work?" → "...When you find a room you like, get Instayhomes Plus to message the landlord and book a viewing." — [:44](src/routes/index.tsx)
  - "What is Instayhomes Plus?" → "A one-time payment by mobile money, from K199, that lets you message landlords for 30 days. It doesn't renew automatically." — [:45](src/routes/index.tsx)
  - "Do I pay rent through Instayhomes?" → "No. Rent and deposit are agreed between you and the landlord. Always view the room before you pay anything." — [:46](src/routes/index.tsx)
  - "What if the listing is fake or not as shown?" → "Tell us within your 30 days of access. Under Tenant Protection you're eligible for a full refund or free unlock credit, whichever you prefer." — [:47](src/routes/index.tsx)
- Closing CTA: "The endless hunt is over" / "Rooms near your campus. Landlords one message away." / button "Find a room" — [src/routes/index.tsx:225-228](src/routes/index.tsx)
- Home footer: "INSTAYHOMES" / "Student accommodation near universities in Zambia: hostels, boarding houses and apartments." Columns: Students ("How it works", "Pricing", "Help", "Contact us") and Landlords ("List your property", "Rental guides"). Bottom line: "© {year} Instayhomes · Made in Lusaka" — [src/routes/index.tsx:238-253](src/routes/index.tsx)
- Signed-in home: "Welcome back, {firstName}" and "Landlords you've messaged" — [src/components/welcome-back.tsx:25](src/components/welcome-back.tsx), [:34](src/components/welcome-back.tsx)

**First-visit "stories" overlay (shown site-wide once; it can only be closed from the last slide)**
- The code comment explains the design: "so nobody misses that contacting landlords needs a plan" — [src/components/welcome-stories.tsx:1-3](src/components/welcome-stories.tsx)
- Slide 1: kicker "Welcome to Instayhomes"; title "EVERY HOME / HERE IS REAL"; lead 'No fake listings, no agents asking for "viewing fees". We check every landlord before their home goes live.' — [src/components/welcome-stories.tsx:41-43](src/components/welcome-stories.tsx)
- Slide 2: "How you contact landlords"; "PAY ONCE. / TALK TO ALL OF THEM."; "Pick a plan when you find a place you like. For 30 days you can WhatsApp or call any landlord, as often as you want." Plan list: Self-service K199 "Contact every landlord yourself"; Assisted K399 "We shortlist rooms and set up viewings for you" (Recommended); International $50 "Moving from abroad? We help one-on-one, you pay after choosing"; "Each plan gives you 30 days" — [src/components/welcome-stories.tsx:47-49](src/components/welcome-stories.tsx), [:97-120](src/components/welcome-stories.tsx)
- Slide 3: "Tenant Protection, on every plan"; "WENT WRONG? / GET A REFUND."; "You're not paying and hoping for the best." Rows: "Not as shown, or no longer available?" → "Tell us and you're eligible for a refund."; "Bad experience with a landlord?" → "Report it. We step in, and you're eligible for a refund."; "Real people, fast" → "Our team is on WhatsApp whenever you need us." — [src/components/welcome-stories.tsx:53-55](src/components/welcome-stories.tsx), [:126-128](src/components/welcome-stories.tsx)
- Slide 4: "That's it"; "FIND IT. / CHAT. MOVE IN."; "Rent and move-in dates are agreed directly with your landlord on WhatsApp. You only ever pay Instayhomes for your plan." Bullets: "What you see is what's there: real photos, real prices", "Availability kept up to date by the landlord", "Browse every home for free, no account needed". Footnote: "Your plan gets you in touch with landlords. The room is yours once you and the landlord agree, usually after a viewing." Button: "Got it, show me homes" — [src/components/welcome-stories.tsx:59-61](src/components/welcome-stories.tsx), [:258-277](src/components/welcome-stories.tsx)
- A code comment flags the refund wording as provisional: "PLACEHOLDER: refunds are described as "eligible"; link the refund policy here once it exists." — [src/components/welcome-stories.tsx:37](src/components/welcome-stories.tsx)

**Pricing (src/routes/pricing.tsx)**
- Title "Pricing | Instayhomes Plus". Meta: "Browse student accommodation for free. One mobile money payment, from K199, unlocks every verified landlord on WhatsApp for 30 days. Nothing renews." — [src/routes/pricing.tsx:14-18](src/routes/pricing.tsx)
- H1: "One payment. / No subscription." (red second line). Sub: "Browse for free. Pay once with mobile money to chat with every verified landlord for 30 days. Nothing renews." — [src/routes/pricing.tsx:66-73](src/routes/pricing.tsx)
- Card eyebrows: "Recommended" (Assisted), "Moving from abroad" (International), "Do it yourself" (Self-service). The period line uses `accessPeriod` = "30 days of access", or "Invoiced once you've chosen a home" for International. CTAs: "Choose {plan.name}" or "Talk to our team". Every card gets "Covered by Tenant Protection" appended to its feature list — [src/routes/pricing.tsx:96-127](src/routes/pricing.tsx)
- "Pay with" [MTN logo][Airtel logo]; "Prices in Zambian kwacha. International in US dollars." — [src/routes/pricing.tsx:139-144](src/routes/pricing.tsx)
- Band: "You only pay when you're ready to talk to a landlord." / "Searching, browsing and saving homes are always free. Plus only unlocks the chat." — [src/routes/pricing.tsx:162-165](src/routes/pricing.tsx)
- "What you pay for". The "Always free" list (value "Free"): "Searching student accommodation near campus", "Photos, prices and move-in dates", "Saving the homes you like", "Guides on renting safely". The "With Instayhomes Plus" list (value "Plus"): "Chat with every verified landlord on WhatsApp", "Book viewings directly with landlords", "Covered by Tenant Protection" — [src/routes/pricing.tsx:26-34](src/routes/pricing.tsx), [:172-178](src/routes/pricing.tsx)
- FAQ "Questions about pricing": "How do I pay?" → "With MTN MoMo or Airtel Money. You get a prompt on your phone, enter your PIN, and Plus starts straight away. International students are invoiced in US dollars once they've chosen a home."; "Does it renew?" → "No. Plus lasts 30 days from the moment you pay, then simply ends. We never charge you again unless you choose to buy another 30 days."; "What's the difference between Self-service and Assisted?" → "Both unlock every landlord. With Assisted, an Instayhomes agent also helps you shortlist rooms and arrange viewings."; "What if a listing is fake or not as shown?" → "Tell us within your 30 days. Under Tenant Protection you're eligible for a full refund or free unlock credit, whichever you prefer."; "Do I pay rent through Instayhomes?" (same answer as on home) — [src/routes/pricing.tsx:39-56](src/routes/pricing.tsx)
- Closing CTA: "Ready when / you are." + "Find a room" — [src/routes/pricing.tsx:197-203](src/routes/pricing.tsx)

**Plans / checkout (src/routes/plans.tsx), reached from "Chat with landlord" when the student has no plan**
- Title "Instayhomes Plus | Chat with landlords on WhatsApp"; meta "Pay with mobile money to contact landlords directly on WhatsApp." — [src/routes/plans.tsx:69-70](src/routes/plans.tsx)
- Context card: "Unlock chat with the landlord of" [home] (International: "You're asking about") — [src/routes/plans.tsx:283](src/routes/plans.tsx)
- H1: "Get Instayhomes Plus" / "Renew Instayhomes Plus" / "Talk to our team". Sub (`plusPromise`): "One payment gives you 30 days to contact every landlord on Instayhomes, as often as you like." International sub: "Tell us a little about your move. A dedicated person helps you find a home, and you only pay once you've chosen one." Followed by "Covered by Tenant Protection" — [src/routes/plans.tsx:296-299](src/routes/plans.tsx), [src/lib/plus.ts:7](src/lib/plus.ts), [:205](src/lib/plus.ts)
- Plan block: "Your plan" / "Recommended" / "30 days of access" / "Change" / "What's included" / "Covered by Tenant Protection" — [src/routes/plans.tsx:311-356](src/routes/plans.tsx)
- Sign-in: "Continue with Google" / "Continue with email" / "Your plan is saved to your account. You'll come straight back here to pay." — [src/routes/plans.tsx:369-376](src/routes/plans.tsx)
- Fields: "Mobile money number" (validation: "This doesn't look like an Airtel, MTN or Zamtel number." / hint "Airtel, MTN or Zamtel." / " · the number you used last time"); "Email for your receipt"; "Have a promo code?" — [src/routes/plans.tsx:389](src/routes/plans.tsx), [:415](src/routes/plans.tsx), [:975-985](src/routes/plans.tsx), [:1010](src/routes/plans.tsx)
- Pay button: "Pay {price}". While pending it reads "Check your phone to approve {price}"; offline it reads "You're offline" / "Connection lost" — [src/routes/plans.tsx:453](src/routes/plans.tsx)
- Pending microcopy: "Stay on this page until you've approved." / "Send prompt again" / "Cancel". Dropped connection: "If you approve on your phone, the payment still goes through. Keep this page open: we'll confirm as soon as you're back online. You won't be charged twice." / "Connect to the internet to pay. Nothing has been charged." — [src/routes/plans.tsx:458-475](src/routes/plans.tsx)
- Consent line: "By paying you agree to the Instayhomes Plus terms. No other fees." A code comment marks it as "PLACEHOLDER legal wording" — [src/routes/plans.tsx:479-480](src/routes/plans.tsx)
- PIN reassurance: "You approve the payment on your own phone. Instayhomes never sees or asks for your PIN." — [src/routes/plans.tsx:487](src/routes/plans.tsx)
- Compare screen: "Back to payment" / H1 "A plan for you" / "{code} applied: {n}% off every plan" / "Keep {name}" or "Choose {name}" / "No payment until you choose" (International) / "Add promo code" / "That code isn't valid. Check the spelling and try again." — [src/routes/plans.tsx:526-651](src/routes/plans.tsx)
- Success: "Payment received" / "Opening WhatsApp…" / "{price} from +260 {phone} · Ref {ref}" / "Receipt sent to {email}" / "Open WhatsApp" / "Back to the listing". For a landlord with no WhatsApp: "{firstName} takes calls, not WhatsApp. Call to arrange a viewing." — [src/routes/plans.tsx:681-704](src/routes/plans.tsx)
- Renew banner: "Your Plus ends on {date}." / "Renew now and the new 30 days start when these end." / "Your Plus ended on {date}." / "Renew to chat with landlords again." — [src/routes/plans.tsx:716-719](src/routes/plans.tsx)
- Failures: "Payment didn't go through" / "Your mobile money provider didn't complete the payment. This usually means the balance was too low or the network timed out."; "Payment declined" / "...so nothing was paid."; "Payment cancelled" / "You cancelled before approving, so nothing was paid." A summary table shows "Charged: Nothing" and the CTA is "Try again" — [src/routes/plans.tsx:729-759](src/routes/plans.tsx)
- Already has a plan: "You already have Plus" / "{plan} · {n} days left, until {date}" — [src/routes/plans.tsx:775-777](src/routes/plans.tsx)
- International form: "WhatsApp number", "University", "Arriving", "Monthly budget" ("How much can you spend on rent?"); upsell "Already in Zambia? Assisted gives you instant access to every landlord, paid with mobile money. No waiting for our team." / "Switch to Assisted · K399"; "Send to our team" / "No payment now. Details also go to {email}." Done screen: "Thanks, {name}" / "Message us on WhatsApp to get started. We reply within 2 hours." / "Message us now" / steps "You told us about your move", "We help you choose", "You pick a home, we send the invoice" — [src/routes/plans.tsx:1136-1302](src/routes/plans.tsx), [src/lib/plus.ts:209](src/lib/plus.ts)

**Contact-landlord paywall (src/components/contact-landlord.tsx, plus-status.tsx)**
- Logic: with no plan, "Chat with landlord" sends the student to /plans. No warning modal appears first. With a plan, WhatsApp opens with a prefilled message — [src/components/contact-landlord.tsx:1-5](src/components/contact-landlord.tsx), [:39-44](src/components/contact-landlord.tsx)
- Prefilled message: "Hi! I found {room} (K{price}/month) at your {home} on Instayhomes. Is it still available?" — [src/lib/homes.ts:446-449](src/lib/homes.ts)
- `PlusHint` under the CTA. No plan: lock icon + "One Plus payment unlocks every landlord" (short form: "With Instayhomes Plus"). Ended: lock + "Your Plus ended {date}. Renew to chat again." Active: "Opens WhatsApp with your message ready." / "Shows the landlord's number". The code comment says the purpose is "so the payment step is no surprise" — [src/components/contact-landlord.tsx:167-184](src/components/contact-landlord.tsx)
- After WhatsApp opens: "Opening WhatsApp…" / "Your message to {firstName} is ready in WhatsApp. Just press send." / "WhatsApp didn't open?" / "Try again" / "Copy your message" / "Call {phone}" / "No WhatsApp? Get it free" / "Done" — [src/components/contact-landlord.tsx:91-136](src/components/contact-landlord.tsx)
- No-WhatsApp landlord: "{firstName} takes calls, not WhatsApp" / "Call or text {firstName} to ask about the room and arrange a viewing." / "Send your message as an SMS" / "Copy number" / "Prefer WhatsApp? Our team can connect you" — [src/components/contact-landlord.tsx:91-116](src/components/contact-landlord.tsx)
- Plus status card. None: "No Plus yet" / "Browsing is free. One payment, from K199, lets you chat with every landlord for 30 days." / "Get Plus". Ended: "Your Plus ended on {date}" / "You can still browse and save homes. Renew {plan} ({price}) to chat with landlords again." / "Renew Plus". Active: "Plus is on · {plan}" or "Ending soon · {plan}" / "{n} days left" / "Until {date}. It doesn't renew by itself." / "Renewing now adds 30 days after {date}." — [src/components/plus-status.tsx:16-71](src/components/plus-status.tsx)

**Listing (src/routes/listing.tsx)**
- Meta description: "{type} in {place}..., from K{price} a month. Verified landlord, covered by Tenant Protection." — [src/routes/listing.tsx:79](src/routes/listing.tsx)
- Trust pair near the top and in the side card: "Tenant verified" + "Covered by Tenant Protection" — [src/routes/listing.tsx:429-430](src/routes/listing.tsx), [:532-533](src/routes/listing.tsx)
- Landlord row: "Listed by {firstName}" / "Verified landlord · {n} years on Instayhomes" / "WhatsApp or call:" followed by a masked number ("+260 97 ••• ••45") and a lock icon (aria "Unlocks with Plus"). The code comment says the masking is "enough to look real, not enough to use". CTA: "Message landlord" / "Contact landlord" — [src/routes/listing.tsx:130-131](src/routes/listing.tsx), [:807-838](src/routes/listing.tsx)
- Price card: "From K{price}", "Deposit", "Minimum stay", CTA "Chat with landlord" (or "Contact landlord"), `PlusHint`, "Move-in date, length of stay and viewing are agreed with the landlord in the chat." — [src/routes/listing.tsx:509-527](src/routes/listing.tsx)
- Room cards: "Ask about this room" / "Fully booked". The room gallery CTA reads "Ask about {room} · K{price} / month" — [src/routes/listing.tsx:578](src/routes/listing.tsx), [:637](src/routes/listing.tsx)
- Report prompt: "Something not right?" / "Fake, already taken or not as shown. Our team checks every report." + "Report this home" — [src/routes/listing.tsx:499-500](src/routes/listing.tsx)
- Removed listing: "This home is no longer listed" / "The landlord has taken {title} down, so it can't be booked..." — [src/routes/listing.tsx:200-205](src/routes/listing.tsx)

**Search (src/routes/search.tsx) and cards**
- Meta: "...from verified landlords. Browse for free, then chat with landlords on WhatsApp." / og: "...covered by Tenant Protection." — [src/routes/search.tsx:33-36](src/routes/search.tsx)
- H1 "Student accommodation in Zambia" or a university-specific heading. A "Covered by Tenant Protection" link sits next to it — [src/routes/search.tsx:96](src/routes/search.tsx), [:190-196](src/routes/search.tsx)
- Empty states: "No homes near {short} yet" / "We're checking landlords near {name} now. Leave your WhatsApp number or email and we'll message you when the first home is listed." / "Tell me" — [src/routes/search.tsx:266-293](src/routes/search.tsx)
- Card badge: "Verified landlord"; "From K{price}"; "No longer listed" — [src/components/home-card.tsx:48-70](src/components/home-card.tsx)

**Report a home (src/components/report-home.tsx)**
- Reasons: "It's fake or a scam", "It's already taken", "Photos or details aren't true", "The price is different", "The landlord asked for money before a viewing", "Something else" — [src/components/report-home.tsx:14-21](src/components/report-home.tsx)
- "Tell us more (optional)" / "What happened? Dates, amounts and names help." / "Send report" / "The landlord isn't told who reported." — [src/components/report-home.tsx:101-113](src/components/report-home.tsx)
- Thank-you: "Thanks for telling us" / "Our team checks every report within 24 hours and takes homes down when they break our rules." For Plus holders who picked one of the first three reasons: "Paid for Plus because of this home?" / "Tenant Protection gives you a full refund or free unlock credit." / "Ask for a refund or credit" — [src/components/report-home.tsx:66-81](src/components/report-home.tsx)

**Claim (src/routes/claim.tsx, claim-status.tsx)**
- Title "Ask for a refund or credit | Tenant Protection | Instayhomes" — [src/routes/claim.tsx:34](src/routes/claim.tsx)
- Gates. Signed out: "Log in to ask for a refund or credit" / "Tenant Protection is tied to your Plus payment, so we need to know it's you." No Plus: "Tenant Protection comes with Plus" / "It covers the homes you contact during your 30 days of Plus. You haven't paid for Plus, so there's nothing to refund. If a home looks wrong, report it from its page and our team will check it." Expired: "Your cover ended on {date}" / "Tenant Protection covers the 30 days of your Plus. If something went wrong during that time, our team can still look at it." — [src/routes/claim.tsx:56-82](src/routes/claim.tsx)
- Form: H1 "Ask for a refund or credit" / "You're covered until {date}. Tell us what happened and our team will check within 2 working days." Fields: "Which home?", "What happened?" (only three options: "It was fake or a scam", "It was already taken", "It wasn't as advertised"), "Tell us more", "What would you like?" with "Full refund" ("Your full Plus payment, back to your mobile money.") or "Free unlock credit" ("30 more days of Plus to keep searching, added straight away once approved."). Button "Send request". Note: "We may message you on WhatsApp for screenshots or receipts." — [src/routes/claim.tsx:191-265](src/routes/claim.tsx), [src/lib/activity.ts:71-75](src/lib/activity.ts)
- Confirmation: "We've got your request" / "Our team will check {home} within 2 working days and message you on WhatsApp." Tips: "Don't pay the landlord anything more while we check.", "Keep screenshots of your chats and any receipts.", "You'll see updates in your account." — [src/routes/claim.tsx:276-293](src/routes/claim.tsx)
- Status chips: "Received", "We're checking", "Refund sent", "Credit added", "Not approved". Steps: "Request received" → "Our team checks the home" ("Within 2 working days") → "Refund to +260 {phone}" / "Free unlock credit: 30 more days". Declined: "We couldn't confirm the problem" / "If you have more proof, like screenshots or receipts, send it to our team. We reply within 2 hours." — [src/components/claim-status.tsx:7-89](src/components/claim-status.tsx)

**Help (src/routes/help.tsx)**
- "How can we help?" / "Find an answer, or chat with our team." / topics "Contacting landlords", "Plans and payments", "Tenant Protection and refunds" ("What's covered and how to claim"), "Your account", "Safety and reporting" ("Scams, wrong listings, bad experiences"), "For landlords" — [src/routes/help.tsx:49-75](src/routes/help.tsx), [:219-222](src/routes/help.tsx)
- Quick chips: "Get a refund", "Payment didn't go through", "Report a listing", "Change my plan" — [src/routes/help.tsx:179-182](src/routes/help.tsx)
- "Chat with us" / "Usually replies within 2 hours" / "Still need help?" / "Chat on WhatsApp" / "Email us · within a day". Hours (placeholder): "Monday to Saturday, 8am to 8pm" — [src/routes/help.tsx:37](src/routes/help.tsx), [:324-367](src/routes/help.tsx)
- FAQ answers are quoted under Q4.

**About (src/routes/about.tsx)**
- Hero: "Real homes near campus." / accent "Real people on WhatsApp." / "Instayhomes helps students in Zambia find hostels, boarding houses and student apartments from verified landlords. Made in Lusaka." — [src/routes/about.tsx:57-59](src/routes/about.tsx)
- "Why we started" (marked PLACEHOLDER): "Most students find a room through WhatsApp groups and Facebook posts: blurry photos, prices that change when you call, and deposits paid to people who don't own the room. We started Instayhomes so the search begins with homes that are real. Our team checks every landlord, and every listing shows its price and move-in date." — [src/routes/about.tsx:66-74](src/routes/about.tsx)
- "What you get": "Verified landlords" ("We confirm who owns the home before it goes up."), "One payment, every landlord" ("From K199 for 30 days of WhatsApp chats."), "Tenant Protection" ("Fake, taken or not as shown? Full refund or free unlock credit."), "Real people, fast" ("Our team replies on WhatsApp within 2 hours.") — [src/routes/about.tsx:28-44](src/routes/about.tsx)
- Closing CTA: "Your room is / out there." — [src/routes/about.tsx:119-121](src/routes/about.tsx)

**Login (src/routes/login.tsx)**
- Desktop panel: "YOUR NEXT HOME / IS ONE CHAT AWAY" / "Verified landlords, real photos, and Tenant Protection on every plan." — [src/routes/login.tsx:79-83](src/routes/login.tsx)
- "Welcome to Instayhomes" / "Log in or sign up" / "No password needed." Context line: "Log in to message the landlord of" {room · K{price}/month} — [src/routes/login.tsx:184-194](src/routes/login.tsx)
- "We'll email you a 6-digit code to log in. By continuing you agree to our Terms and Privacy Policy." / "Are you a landlord? List your property" — [src/routes/login.tsx:235-245](src/routes/login.tsx)
- Name step: "What should we call you?" / "Where do you study? (optional)" / "Create my account" / "Your name is shared with landlords you message." — [src/routes/login.tsx:404-441](src/routes/login.tsx)
- Error copy: "Too many tries" / "For your safety we've paused this code..." — [src/routes/login.tsx:300-302](src/routes/login.tsx)

**Account (src/routes/account.tsx)**
- Signed out: "Log in to see your account" / "Your Plus, receipts, saved homes and Tenant Protection requests are all here." — [src/routes/account.tsx:60-61](src/routes/account.tsx)
- Rows: "Plan", "Paid" ("{price} from +260 {phone}"), "On", "Reference", "Receipt sent to". TP block: "Covered until {date}" / "Not covered right now"; "Home fake, taken or not as advertised? Ask for a refund or credit." / "Tenant Protection comes with Plus." Also "Mobile money number" with "None saved. We'll ask when you pay." / "Forget" — [src/routes/account.tsx:93-154](src/routes/account.tsx)

**Footer (shared)**
- Short footer links: "About", "Help", "Guides", "Terms", "Privacy". Many other footer labels are still "#" placeholders — [src/components/site-footer.tsx:6-7](src/components/site-footer.tsx), [:81](src/components/site-footer.tsx)

### Inferences
- The payment ask shows up early and often: in the hero subhead ("Unlock and chat"), on How it works step 2, in the forced first-visit stories (which cannot be dismissed early), in the PlusHint under every CTA, and in the masked number with its lock.
- Checkout does a lot to reassure: no PIN, "Nothing has been charged", "You won't be charged twice", "No other fees". This is strong, reusable trust material.

### Gaps
- The landlord and full footers are partly placeholder ("#" links). The real copy for "Contact us" and "Rental guides" doesn't exist yet.

## 2. Plan names, prices, durations, features and inconsistencies

### Takeaway
The product is "Instayhomes Plus" and has three plans. Self-service costs K199, Assisted costs K399 (shown as "Recommended"), and International costs $50 (invoiced later). Each lasts 30 days and none auto-renews. The code marks the prices as real and most feature lines as placeholders. The copy is inconsistent in several places: payment networks, how far the refund cover reaches, response times, and the "verified" label.

### Cited Findings
- The code comment says: "Prices are real... The rest of `features` is PLACEHOLDER copy until each plan's contents are confirmed." — [src/lib/plus.ts:5-6](src/lib/plus.ts)
- Self-service, K199 (ZMW 199): "Contact every landlord on Instayhomes", "Message as many as you like, whenever you like", "Chat directly on WhatsApp, with your first message written for you" — [src/lib/plus.ts:10-17](src/lib/plus.ts)
- Assisted, K399: "Contact every landlord on Instayhomes, as often as you like", "An Instayhomes agent helps you shortlist rooms", "Help arranging viewings with landlords". `recommendedPlanId = "assisted"` — [src/lib/plus.ts:18-25](src/lib/plus.ts), [:189](src/lib/plus.ts)
- International, $50 (USD): "A dedicated person helps you one-on-one", "We shortlist rooms and arrange viewings for you", "Nothing to pay until you've picked a place"; "Invoiced once you've chosen a home" — [src/lib/plus.ts:26-33](src/lib/plus.ts), [:206](src/lib/plus.ts)
- Duration: `PLUS_DAYS = 30`; "Plus lasts 30 days and doesn't renew by itself". Renewing early adds 30 days after the current end. "Ending soon" kicks in 3 days before the end — [src/lib/plus.ts:43-48](src/lib/plus.ts), [:101-113](src/lib/plus.ts)
- Promo code demo: STUDENT10 = 10% off (marked placeholder) — [src/lib/plus.ts:186-188](src/lib/plus.ts)
- Payment and storage are demos (localStorage). The team WhatsApp number is a placeholder: "+260 970 000 123" — [src/lib/plus.ts:41-43](src/lib/plus.ts), [:207-208](src/lib/plus.ts)

**Inconsistencies**
- *Payment networks.* Pricing and How it works name only "MTN MoMo or Airtel Money", and only MTN and Airtel logos appear ([src/routes/pricing.tsx:40](src/routes/pricing.tsx), [:139-141](src/routes/pricing.tsx); [src/components/how-it-works.tsx:25](src/components/how-it-works.tsx)). Help, the guide and checkout validation also include Zamtel ("Airtel Money, MTN MoMo or Zamtel Kwacha") ([src/routes/help.tsx:136](src/routes/help.tsx); [src/lib/guides-content.ts:380](src/lib/guides-content.ts); [src/routes/plans.tsx:975-985](src/routes/plans.tsx)). The MTN logo itself is a "drawn stand-in" ([src/components/payment-logos.tsx:2](src/components/payment-logos.tsx)).
- *"Pay once, by mobile money" vs International.* The Terms say "You pay once, by mobile money" ([src/lib/legal.ts:38](src/lib/legal.ts)), but International is invoiced in USD after the student chooses a home ([src/lib/legal.ts:39](src/lib/legal.ts); [src/routes/pricing.tsx:40](src/routes/pricing.tsx)).
- *"From K199" framing vs the recommended plan.* Every headline anchors on "from K199", while pricing and checkout highlight Assisted (K399) as "Recommended" ([src/routes/pricing.tsx:96](src/routes/pricing.tsx); [src/routes/plans.tsx:312](src/routes/plans.tsx)). The plans.tsx comment says checkout defaults to "Self-service unless changed" ([src/routes/plans.tsx:44](src/routes/plans.tsx)).
- *Tenant Protection on International.* "Covered by Tenant Protection" is added to every card, International included ([src/routes/pricing.tsx:127](src/routes/pricing.tsx); [src/routes/plans.tsx:583](src/routes/plans.tsx)), and the copy says "Tenant Protection, on every plan" / "It comes with every plan" ([src/components/welcome-stories.tsx:53](src/components/welcome-stories.tsx); [src/routes/help.tsx:115](src/routes/help.tsx)). But the claim flow is tied to "your 30 days of Plus" and the Plus record ([src/routes/claim.tsx:57](src/routes/claim.tsx), [:71](src/routes/claim.tsx)). Nothing defines how an invoiced International plan would be refunded.
- *Credit wording.* "Free unlock credit gives you a new 30 days of access at no cost" ([src/lib/legal.ts:47](src/lib/legal.ts)) vs "30 more days of Plus added" ([src/components/claim-status.tsx:26](src/components/claim-status.tsx)) vs "added straight away once approved" ([src/routes/claim.tsx:257](src/routes/claim.tsx)).
- *Response times vary by surface.* Team reply "within 2 hours" ([src/lib/plus.ts:209](src/lib/plus.ts)); "Our team is on WhatsApp whenever you need us" ([src/components/welcome-stories.tsx:128](src/components/welcome-stories.tsx)) vs hours "Monday to Saturday, 8am to 8pm" ([src/routes/help.tsx:37](src/routes/help.tsx)); reports checked "within 24 hours" ([src/components/report-home.tsx:68](src/components/report-home.tsx)); claims checked "within 2 working days" ([src/routes/claim.tsx:192](src/routes/claim.tsx)); email "within a day" ([src/routes/help.tsx:367](src/routes/help.tsx)). The Terms give no timeframe; they only say "We'll review it and reply on WhatsApp" ([src/lib/legal.ts:48](src/lib/legal.ts)).
- *The "verified" label.* Cards say "Verified landlord" ([src/components/home-card.tsx:52](src/components/home-card.tsx)), while the listing and stories badge says "Tenant verified" ([src/components/verified-badge.tsx:19](src/components/verified-badge.tsx); [src/routes/listing.tsx:429](src/routes/listing.tsx), [:532](src/routes/listing.tsx)). The Terms call it "a blue tick" ([src/lib/legal.ts:55](src/lib/legal.ts)).
- *What verification means.* "We vet every landlord and check property photos" ([src/lib/legal.ts:55](src/lib/legal.ts); [src/components/tenant-protection.tsx:19](src/components/tenant-protection.tsx)) vs "Our team confirms who owns the home" ([src/routes/help.tsx:167](src/routes/help.tsx); [src/routes/about.tsx:29](src/routes/about.tsx)) vs "We confirm you own or manage the home" ([src/routes/landlords.tsx:43](src/routes/landlords.tsx)).
- *How to report.* Help says "Message our team on WhatsApp with the name of the listing" ([src/routes/help.tsx:160](src/routes/help.tsx)), while the listing page has an in-app "Report this home" form ([src/components/report-home.tsx:28](src/components/report-home.tsx)).

### Inferences
- If the brand leads with "from K199", the K399 "Recommended" default will feel like an upsell. The brand foundation should pick one anchor.

### Gaps
- The final plan features are not confirmed in code (marked placeholder). It is unclear whether Self-service, Assisted and International differ in Tenant Protection terms.

## 3. Transactional and scam-adjacent words: counts and locations

### Takeaway
"Unlock" is the core verb for the paywall. It appears in student-facing copy about 25 times across 14 files, and it is built into the refund product's name ("free unlock credit"). "Access fee" appears only once, as the heading "Guaranteed access-fee refund". "Premium" never appears. "Plus" is everywhere (product name). "Claim" mostly stays in code; the student-facing UI uses "request" and "Ask for a refund or credit".

### Cited Findings
Method: `grep -ohiwE` over src/routes/*.tsx, src/components/*.tsx and src/lib/*.ts, excluding admin. The raw counts include code identifiers; the user-facing estimates come from reviewing each line.
- **unlock\***: 31 raw matches, ~25 user-facing. Locations: [src/routes/index.tsx:27,47,133](src/routes/index.tsx) ("Unlock and chat with them on WhatsApp"); [src/components/how-it-works.tsx:24,353](src/components/how-it-works.tsx) ("One payment unlocks every landlord", "Every landlord unlocked"); [src/components/contact-landlord.tsx:183](src/components/contact-landlord.tsx) ("One Plus payment unlocks every landlord"); [src/routes/plans.tsx:283](src/routes/plans.tsx) ("Unlock chat with the landlord of"); [src/routes/pricing.tsx:18,48,52,165](src/routes/pricing.tsx); [src/routes/listing.tsx:823](src/routes/listing.tsx) (aria "Unlocks with Plus"); [src/lib/guides-content.ts:110,351,384](src/lib/guides-content.ts). The phrase "free unlock credit" appears in [src/lib/legal.ts:22,46,47](src/lib/legal.ts), [src/components/tenant-protection.tsx:15](src/components/tenant-protection.tsx), [src/components/report-home.tsx:79](src/components/report-home.tsx), [src/components/claim-status.tsx:27](src/components/claim-status.tsx), [src/routes/claim.tsx:258](src/routes/claim.tsx), [src/routes/about.tsx:39](src/routes/about.tsx), [src/routes/help.tsx:107](src/routes/help.tsx), [src/routes/index.tsx:47](src/routes/index.tsx) and [src/routes/pricing.tsx:52](src/routes/pricing.tsx).
- **"access fee"**: exactly one occurrence, the heading "Guaranteed access-fee refund" — [src/components/tenant-protection.tsx:14](src/components/tenant-protection.tsx). This is the only place the product is called a "fee".
- **fee/fees** (user-facing): "Guaranteed access-fee refund" ([src/components/tenant-protection.tsx:14](src/components/tenant-protection.tsx)); 'no agents asking for "viewing fees"' ([src/components/welcome-stories.tsx:43](src/components/welcome-stories.tsx)); "No other fees." ([src/routes/plans.tsx:480](src/routes/plans.tsx)); 'A "holding fee" by mobile money before you've seen the room is the most common trick.' ([src/lib/guides-content.ts:73](src/lib/guides-content.ts)). The other raw hits are code (FEEDBACK_KEY, "feedback" comments).
- **access**: 18 raw. Key strings: "30 days of access" (`accessPeriod`, [src/lib/plus.ts:8](src/lib/plus.ts), shown on pricing and checkout); "within your 30 days of access" ([src/routes/index.tsx:47](src/routes/index.tsx); [src/routes/help.tsx:107](src/routes/help.tsx); [src/lib/legal.ts:46](src/lib/legal.ts)); "Assisted gives you instant access to every landlord" ([src/routes/plans.tsx:1226](src/routes/plans.tsx)); "money left your account but you don't have access" ([src/routes/help.tsx:121](src/routes/help.tsx)).
- **pay\***: 126 raw (plans.tsx 33, help.tsx 19, guides-content.ts 16, pricing.tsx 14). It is used heavily in both senses: paying Instayhomes ("Pay {price}", "Pay once") and the safety advice ("Always view the room before you pay anything").
- **lock/locked**: 12 raw. Lock icons appear on the paywall hint ([src/components/contact-landlord.tsx:177,183](src/components/contact-landlord.tsx)), on the masked number ([src/routes/listing.tsx:823](src/routes/listing.tsx)), and drawn in the Plus visual ([src/components/how-it-works.tsx:350-351](src/components/how-it-works.tsx)). "locked" also appears in login errors ([src/routes/login.tsx:302](src/routes/login.tsx)).
- **premium**: 0.
- **Plus**: 171 raw (code included). It is used as a product name ("Instayhomes Plus") and as a state ("No Plus yet", "Plus is on", "Renew Plus", "Paid for Plus because of this home?").
- **claim**: 83 raw, mostly identifiers (Claim type, /claim route). User-facing: the Help topic "What's covered and how to claim" ([src/routes/help.tsx:62](src/routes/help.tsx)). The claim UI itself says "request" and "Ask for a refund or credit".
- **refund\***: 47 raw across 12 files. **guarantee\***: 2 — "Guaranteed access-fee refund" ([src/components/tenant-protection.tsx:14](src/components/tenant-protection.tsx)) and the Terms' "we can't guarantee every detail of every home" ([src/lib/legal.ts:72](src/lib/legal.ts)). **subscription**: 1 user-facing ("No subscription." [src/routes/pricing.tsx:69](src/routes/pricing.tsx)). **scam**: 5 (report reason, guide titles, Help topic text).
- **verified**: 56 raw. "Verified landlord" appears 20 times and "Tenant verified" 5 times.

### Inferences
- "Unlock" + lock icons + masked numbers + "access" together frame the product as paying to get a landlord's phone number. Students who know the "viewing fee" / "holding fee" scam pattern may read that as risky, and the site's own guide warns about exactly that pattern ([src/lib/guides-content.ts:72-73](src/lib/guides-content.ts)).
- The refund product's name, "free unlock credit", inherits the same verb, so renaming the paywall verb will also mean renaming the credit.

### Gaps
- The counts are raw grep totals and include code. An exact rendered-UI count would need a runtime crawl.

## 4. What Terms, Help and Tenant Protection actually promise

### Takeaway
The legal baseline (Terms, marked DRAFT) promises this: within the student's 30 days of access, if a listing they contacted is fake, already taken or not as advertised, they are "eligible" for a full refund of their plan, or for free unlock credit (a new 30 days), and they choose which. Refunds go to the paying MoMo number. Landlords "must honour" the listed rent, deposit and move-in date. Dishonest landlords are removed and banned. Liability is capped at the plan price. Marketing copy goes further in several places: "Guaranteed", "EVERY HOME HERE IS REAL", "No fake listings", refunds for "bad experience with a landlord", and support "whenever you need us".

### Cited Findings
**Terms (src/lib/legal.ts)**
- Status: `legalIsDraft = true`; "A lawyer must review it before launch"; dated "24 November 2026"; company name and email are placeholders ("hello@instayhomes.com") — [src/lib/legal.ts:2-10](src/lib/legal.ts)
- Short version: "Browsing is free. Messaging landlords needs an Instayhomes Plus plan." / "A plan gives you 30 days of access and isn't renewed automatically." / "Your rental agreement is between you and the landlord, not us." / "If a listing is fake, already taken or not as advertised, you're eligible for a full refund or free unlock credit." — [src/lib/legal.ts:18-23](src/lib/legal.ts)
- Plus: "Each gives you 30 days of access from the moment your payment goes through." / "You pay once, by mobile money. Plans don't renew automatically, so we never charge you again without you choosing to." — [src/lib/legal.ts:37-38](src/lib/legal.ts)
- Refunds: "Under Tenant Protection, you're eligible for a full refund of your plan, or free unlock credit instead, if a listing you contacted turns out to be fake, already taken, or not as advertised. Tell us within your 30 days of access." / "You choose which you'd like. A refund goes back to the mobile money number you paid from. Free unlock credit gives you a new 30 days of access at no cost." / "To ask, message our team with the listing and what was wrong. We'll review it and reply on WhatsApp." — [src/lib/legal.ts:46-48](src/lib/legal.ts)
- Conditions this implies: (a) the listing must be one "you contacted"; (b) only three grounds count: fake, already taken, not as advertised; (c) it must be reported within the 30-day access window; (d) "eligible" means it is reviewed, not automatic. No refund timeframe and no partial-refund rule are stated.
- Landlords: "We vet every landlord and check their property photos before a listing goes live. Checked landlords have a blue tick." / "Landlords must honour the rent, deposit and move-in date shown on their listing. We flag unfair lease terms, and we remove and ban landlords who are dishonest." / "Your rental agreement, rent and deposit are between you and the landlord. Instayhomes isn't a party to that agreement and doesn't collect rent. Always view a home before you pay any rent or deposit." — [src/lib/legal.ts:55-57](src/lib/legal.ts)
- Liability: "We work hard to keep listings accurate and landlords checked, but we can't guarantee every detail of every home. Our responsibility to you is limited to the amount you paid for your plan, except where the law of Zambia says otherwise." — [src/lib/legal.ts:72](src/lib/legal.ts)
- Account rules: users must be at least 16; "We may close accounts that break these terms" — [src/lib/legal.ts:30](src/lib/legal.ts), [:65](src/lib/legal.ts)
- Privacy: "We collect only what we need: your name, email and mobile money number." / "We never sell your data." / "We never see or store your PIN." / Zambia's Data Protection Act rights, with a reply "within 30 days" — [src/lib/legal.ts:94-105](src/lib/legal.ts), [:139-140](src/lib/legal.ts)

**Tenant Protection component (src/components/tenant-protection.tsx)**
- The code comment intends parity: "The Terms..., Help and home page answers promise the same" — [src/components/tenant-protection.tsx:10-12](src/components/tenant-protection.tsx)
- Perks: "Guaranteed access-fee refund" / "If a listing is fake, already taken, or not as advertised, you're eligible for a full refund or free unlock credit. No stress."; "Verified landlords and real places" / "We vet every landlord and check property photos before a listing goes live."; "No hidden price hikes" / "Landlords must honour the rent, deposit and move-in date shown on the listing."; "Support when things go wrong" / "We keep a record of the landlords you contact, flag unfair lease terms, and ban dishonest landlords." — [src/components/tenant-protection.tsx:13-28](src/components/tenant-protection.tsx)
- Sheet a11y description: "What Instayhomes does for you if something goes wrong with your rental." — [src/components/tenant-protection.tsx:69](src/components/tenant-protection.tsx)

**Help FAQ (src/routes/help.tsx)**
- "Can I get a refund?" → "Yes. If a listing is fake, already taken, or not as advertised, Tenant Protection makes you eligible for a full refund of your plan or free unlock credit, whichever you prefer. Tell us within your 30 days of access." — [src/routes/help.tsx:106-107](src/routes/help.tsx)
- "What does Tenant Protection cover?" → "Homes that aren't as shown or are no longer available, and bad experiences with a landlord. Report it and our team steps in. It comes with every plan." — [src/routes/help.tsx:114-115](src/routes/help.tsx)
- "My payment didn't go through..." → "...If a payment fails, no money is taken, so you can try again. If money left your account but you don't have access, message us with the number you paid from." — [src/routes/help.tsx:120-121](src/routes/help.tsx)
- "Can I see a home before I pay rent?" → "Yes, and you always should. Visit in person or ask for a live video walk-through before you pay any rent or deposit..." — [src/routes/help.tsx:100-101](src/routes/help.tsx)
- "How do you check landlords?" → "Our team confirms who owns the home before the listing goes up. Checked landlords have a blue tick." — [src/routes/help.tsx:166-167](src/routes/help.tsx)
- "How long does my plan last?" → "30 days from when you pay. You can message as many landlords as you like in that time." — [src/routes/help.tsx:153-154](src/routes/help.tsx)

**Claim flow limits**
- Requires login and an active Plus or one that has just ended. With no Plus: "there's nothing to refund". After expiry: "our team can still look at it" (no promise of a refund) — [src/routes/claim.tsx:56-79](src/routes/claim.tsx)
- The only grounds offered are fake/scam, already taken, and not as advertised — [src/lib/activity.ts:71-75](src/lib/activity.ts)
- Review time "within 2 working days"; outcomes "Refund sent", "Credit added" or "Not approved" ("We couldn't confirm the problem") — [src/routes/claim.tsx:192](src/routes/claim.tsx); [src/components/claim-status.tsx:7-20](src/components/claim-status.tsx)

**Where marketing goes beyond the Terms**
- "Guaranteed access-fee refund" ([src/components/tenant-protection.tsx:14](src/components/tenant-protection.tsx)) vs "eligible" and "We'll review it" ([src/lib/legal.ts:46-48](src/lib/legal.ts)). The heading and its own body text disagree.
- "EVERY HOME HERE IS REAL" / "No fake listings" ([src/components/welcome-stories.tsx:42-43](src/components/welcome-stories.tsx)) and "What you see is what's there: real photos, real prices" ([:258](src/components/welcome-stories.tsx)) vs "we can't guarantee every detail of every home" ([src/lib/legal.ts:72](src/lib/legal.ts)). The refund scheme itself also assumes some listings will turn out fake.
- "Bad experience with a landlord? Report it. We step in, and you're eligible for a refund." ([src/components/welcome-stories.tsx:127](src/components/welcome-stories.tsx)) and Help's "bad experiences with a landlord" ([src/routes/help.tsx:115](src/routes/help.tsx)) extend cover beyond the Terms' three grounds. The claim form doesn't offer that ground either.
- "WENT WRONG? GET A REFUND." ([src/components/welcome-stories.tsx:54](src/components/welcome-stories.tsx)) is unconditional, while the Terms make refunds conditional.
- "Our team is on WhatsApp whenever you need us" ([src/components/welcome-stories.tsx:128](src/components/welcome-stories.tsx)) vs the placeholder hours Mon–Sat 8am–8pm ([src/routes/help.tsx:37](src/routes/help.tsx)).
- "Tenant Protection, on every plan" / "Covered by Tenant Protection" on International, although cover is defined only by the 30-day Plus record (see Q2).
- "No hidden price hikes" is enforced only by "Landlords must honour..." and banning. No compensation is promised if a landlord breaks it.
- "We keep a record of the landlords you contact" ([src/components/tenant-protection.tsx:27](src/components/tenant-protection.tsx)) does not appear in the Privacy "What we collect" list ([src/lib/legal.ts:103-107](src/lib/legal.ts)), though "Usage: ... homes you look at" is close.

### Inferences
- The safe ceiling for brand claims is the Terms wording: "eligible", the three grounds, "within your 30 days", the student's choice of refund or credit, refund to the MoMo number, landlords "must honour" listed terms, and bans for dishonest landlords. "Guaranteed", "every home is real" and "bad experience" refunds should be dropped or backed by policy.

### Gaps
- No real refund policy page exists yet ([src/components/welcome-stories.tsx:37](src/components/welcome-stories.tsx)). Payout timing after approval is unstated. The Terms are unreviewed drafts.

## 5. Tone and visual trust cues

### Takeaway
The tone is casual, warm and plain-English. It speaks to "you", calls the company "we"/"our team", uses short sentences and contractions, and adds the occasional reassurance ("No stress.", "Just press send."). Local cues are strong: MoMo/Airtel/Zamtel, UNZA/CBU, kwacha (K prices), WhatsApp, Lusaka and NRC. Visually, the brand is red. Red is the primary colour, the CTA colour, the colour of the all-caps headline accents, and the full background of the Tenant Protection sheet. Trust is signalled with ShieldCheck icons, a blue verified tick and WhatsApp green.

### Cited Findings
- Second person plus "our team": e.g. "Our team checks every report within 24 hours" ([src/components/report-home.tsx:68](src/components/report-home.tsx)), "You're not paying and hoping for the best." ([src/components/welcome-stories.tsx:55](src/components/welcome-stories.tsx)), "No stress." ([src/components/tenant-protection.tsx:15](src/components/tenant-protection.tsx)), "Just press send." ([src/components/contact-landlord.tsx:95](src/components/contact-landlord.tsx)).
- Big all-caps headlines with a red second line, set in the Anton display font with DM Sans: `PageHero` "Big all-caps page headline, centred, with an optional red second line" ([src/components/page-bits.tsx:10](src/components/page-bits.tsx)); font import ([src/routes/__root.tsx:99](src/routes/__root.tsx)). Examples: "One payment. / No subscription." ([src/routes/pricing.tsx:66-69](src/routes/pricing.tsx)), "TENANT / PROTECTION" ([src/components/tenant-protection.tsx:85-88](src/components/tenant-protection.tsx)), "YOUR NEXT HOME IS ONE CHAT AWAY" ([src/routes/login.tsx:79-81](src/routes/login.tsx)).
- Primary colour token `--primary: oklch(0.658 0.231 17.1)`, a saturated red/coral, in light mode ([src/styles.css:95](src/styles.css)). The Tenant Protection sheet is drawn "in a red sheet (phones) or window (desktop)" with `bg-primary` ([src/components/tenant-protection.tsx:2](src/components/tenant-protection.tsx), [:74](src/components/tenant-protection.tsx), [:109](src/components/tenant-protection.tsx)). The "Find a room" button is red: 'The red "Find a room" button' ([src/components/page-bits.tsx:176](src/components/page-bits.tsx)). `TickList` is described as "Light-red tick list, as in Tenant Protection" ([src/components/page-bits.tsx:107](src/components/page-bits.tsx)).
- Shield icon (lucide ShieldCheck) next to every "Covered by Tenant Protection" — [src/components/tenant-protection.tsx:58](src/components/tenant-protection.tsx); [src/routes/index.tsx:138](src/routes/index.tsx); [src/routes/plans.tsx:299](src/routes/plans.tsx), [:356](src/routes/plans.tsx), [:583](src/routes/plans.tsx); [src/routes/claim.tsx:109](src/routes/claim.tsx)
- Blue verified tick based on Material Symbols "verified" — [src/components/verified-badge.tsx:1-2](src/components/verified-badge.tsx). WhatsApp-green button `#128C4A` — [src/components/contact-landlord.tsx:19-20](src/components/contact-landlord.tsx). Status colours: emerald "Plus is on", amber "Ending soon", destructive "Not approved" — [src/components/plus-status.tsx:48-51](src/components/plus-status.tsx); [src/components/claim-status.tsx:7-12](src/components/claim-status.tsx)
- Trust imagery: Unsplash stock photos with alt text such as "Happy tenants at home", "A student smiling while chatting at a table", "Four friends laughing at something on a phone" — [src/components/tenant-protection.tsx:97](src/components/tenant-protection.tsx); [src/routes/index.tsx:168](src/routes/index.tsx), [:222](src/routes/index.tsx)
- Local references (raw grep counts across routes, components and lib, code included): WhatsApp 206, MoMo 32 (includes `momo` identifiers), UNZA 16, Lusaka 18, Airtel 15, kwacha 14, CBU 9, Zamtel 5, NRC 3. Examples: "Made in Lusaka" ([src/routes/about.tsx:59](src/routes/about.tsx); [src/routes/index.tsx:253](src/routes/index.tsx)); "Prices in Zambian kwacha" ([src/routes/pricing.tsx:144](src/routes/pricing.tsx)); "Your NRC" ([src/routes/landlords.tsx:68](src/routes/landlords.tsx)); area names Kalingalinga, Riverside, Jesmondine, Linden and Kalundu ([src/components/how-it-works.tsx:311-313](src/components/how-it-works.tsx); [src/routes/search.tsx:118](src/routes/search.tsx)); "+260" country code throughout.
- Safety-education voice in the guides: "How to spot a rental scam", "Five warning signs", "They want money before a viewing.", "If the mobile money account is in someone else's name, stop." — [src/lib/guides-content.ts:50-89](src/lib/guides-content.ts)

### Inferences
- The red that carries the brand also carries Tenant Protection. Red can read as alarm, and blue is the colour that signals verification. Whether red works for a protection message is a design question for the foundation.

### Gaps
- Dark-mode primary (`oklch(0.929 0.013 255.508)`, [src/styles.css:130](src/styles.css)) is near-white. I did not check how TP renders in dark mode.

## 6. Landlord-side messaging and what landlords pay or get

### Takeaway
The landlord page pitches direct WhatsApp leads from nearby students, a "verified badge students trust", and "No middle-man". It never says what landlords pay. No fee, commission or "free to list" claim appears anywhere in the landlord copy. Landlords have to provide an NRC, proof of ownership or management, and room photos. The only obligations stated for them are in the Terms and Tenant Protection.

### Cited Findings
- Title "List your property | Instayhomes"; meta "List your hostel, boarding house or student apartment on Instayhomes and students near the university message you directly on WhatsApp." — [src/routes/landlords.tsx:21-25](src/routes/landlords.tsx)
- Hero: "Rent to students" / accent "ready to move in." / sub "List your hostel, boarding house or student apartment. Students near the university message you directly on WhatsApp." — [src/routes/landlords.tsx:94-96](src/routes/landlords.tsx)
- How it works: "Message our team" ("Tell us about your property on WhatsApp."), "We check it's yours" ("We confirm you own or manage the home. You get a verified badge."), "We put up your listing" ("Photos, rooms, prices and move-in dates."), "Students message you" ("On WhatsApp, ready to book a viewing.") — [src/routes/landlords.tsx:40-46](src/routes/landlords.tsx)
- Why list with us: "A verified badge students trust" / "Verified landlords stand out in search."; "Students near your area" / "They search by university, close to you."; "Direct on WhatsApp" / "No middle-man between you and your tenant." — [src/routes/landlords.tsx:52-63](src/routes/landlords.tsx)
- What you'll need: "Your NRC", "Proof you own or manage the property", "Photos of each room (we can help you take good ones)" — [src/routes/landlords.tsx:67-71](src/routes/landlords.tsx)
- CTA: "Talk to our team" (prefilled "Hi Instayhomes, I'd like to list my property."); closing "Ready to list / your property?" / "Our team replies on WhatsApp within 2 hours." — [src/routes/landlords.tsx:36](src/routes/landlords.tsx), [:83](src/routes/landlords.tsx), [:151-156](src/routes/landlords.tsx)
- I grepped landlords.tsx for "free|fee|commission|pay|cost" and found no matches.
- Help: "How do I list my property?" → "Message our team on WhatsApp. We'll confirm you own the home, then help you put up your listing with photos, price and move-in dates." — [src/routes/help.tsx:172-173](src/routes/help.tsx)
- Landlord obligations are stated only on the student side: "must honour the rent, deposit and move-in date"; "we remove and ban landlords who are dishonest"; "Don't use Instayhomes to ... advertise homes you don't have the right to rent." — [src/lib/legal.ts:30](src/lib/legal.ts), [:56](src/lib/legal.ts)
- Login cross-sell: "Are you a landlord? List your property" — [src/routes/login.tsx:242-245](src/routes/login.tsx)
- Landlord identity shown to students: first name only, "{n} years on Instayhomes", a masked phone number. "Your name is shared with landlords you message." — [src/routes/listing.tsx:807-822](src/routes/listing.tsx); [src/routes/login.tsx:441](src/routes/login.tsx)

### Inferences
- The site says nothing about landlord pricing, so students can't see that landlords pay nothing (if that is the model). The money flow looks one-sided: students pay, landlords get leads. For a trust-first brand, saying who pays what, on both sides, is an open opportunity.
- "No middle-man" for landlords could sit awkwardly next to students paying Instayhomes to reach those same landlords.

### Gaps
- The codebase does not show the landlord business model (free, commission or subscription). No landlord terms, landlord dashboard or landlord agreement copy exists in the repo.
