# Make the first landlord chat feel safe

Instayhomes should not build its brand on being a cheap way to reach landlords. It should be the one place in Zambia where a student knows who they are talking to before any rent money comes up, and where the only money paid up front goes to a named company, not a stranger, and comes back if the listing turns out to be false. That matters because the product sits right on top of the scam students have been warned about. Documented Zambian rental frauds take bed-space-sized payments for rooms that don't exist, and universities now tell students never to send money to a person for help finding a room. "Pay K199 to unlock a landlord" looks almost exactly like that scam. The research points to one fix with four parts. First, name the fee for what it buys (30 days of chats), not for the barrier it removes ("unlock", "access fee"). Second, treat Tenant Protection as the main trust mechanism, but scope it to what it actually covers: the plan fee, not the tenancy. Third, say every promise in "if we confirm, you choose" language, which is certain enough to calm people down and still fits the draft Terms. Fourth, sound like a third-year student who has seen every trick, not like a SaaS landing page. The current site already has strong pieces, especially the mobile-money checkout reassurance. But it overpromises in at least 16 places: "Guaranteed", "EVERY HOME HERE IS REAL", refunds for "bad experience with a landlord", support "whenever you need us", and cover on the International plan. The draft Terms back none of these. The overpromise audit below lists each one with its file and a compliant rewrite. Several recommendations rest on inference rather than Zambian evidence, and no local slang should ship before students check it. The final section says what to test first.

## Students arrive primed to read K199 as the scam they were warned about

The demand is real and it is not going away. UNZA had **4,179 bed spaces for 35,131 students** in December 2025. Its Vice-Chancellor said the shortfall leaves "the vast majority of our students to seek accommodation in unregulated, often unsafe environments off-campus" ([Lusaka Star](https://lusakastar.com/news/unza-requires-k700-million-rehabilitation)), and UNZA's own student affairs unit says it "does not guarantee accommodation to every student" ([UNZA DOSA](https://unza.zm/dosa/about-unit)). The supply that fills this gap is mostly informal. Lusaka City Council once closed 46 boarding houses in a single sweep ([Lusaka Times](https://www.lusakatimes.com/2019/05/31/lusaka-city-council-closes-down-46-boarding-houses/)). ZIEA cites more than 5,000 unlicensed dealers ([TI Zambia](https://tizambia.org.zm/2023/06/the-mushrooming-of-non-registered-estate-agents-presents-a-huge-corruption-and-money-laundering-risk-in-zambias-land-sector/)). When an unlicensed agent was convicted in June 2025, commentary on the case noted that ZIEA wants to stop agents collecting **"viewing fees"** ([Zambian Observer](https://zambianobserver.com/fake-estate-agent-convicted/)).

The scams that are documented look a lot like the Instayhomes fee. In 2019 a Lusaka student was charged on eight counts for "falsely pretending that he had a room for rent". His victims paid between **K1,000 and K12,100** each, between December and March, which is intake season ([Diggers](https://diggers.news/courts/2019/05/28/student-swindles-fellows-out-of-k24000-by-pretending-to-have-room-for-rent/)). Mulungushi University's July 2026 memo says "at no point should any student be asked to send money to another person for assistance with room applications" ([Mulungushi memo](https://www.mu.ac.zm/media/attached_files/Notice_for_Accommodation_Final.pdf)). In Bulawayo, police arrested a WhatsApp "accommodation agent" who collected small viewing and access fees by mobile money ([Herald](https://www.heraldonline.co.zw/police-arrest-alleged-accommodation-scam-agent/)). The closest global example is Craigslist: an NYU study found the most common rental scam asked people to pay for a credit report on a property that didn't exist, which is a small upfront fee before contact ([NYU Tandon](https://engineering.nyu.edu/news/renter-beware-study-finds-craigslist-catches-barely-half-scam-rental-listings)). The site's own safety guide says a "holding fee" paid by mobile money before you've seen the room "is the most common trick" (`src/lib/guides-content.ts:73`). Instayhomes is asking students to make a payment whose shape it tells them elsewhere to distrust. The brand has to break that pattern on purpose, and it has to do it everywhere the fee appears.

The wider mobile-money climate makes this harder. Zambia's financial inclusion reached **80.1% in 2025**, mainly through mobile money ([Zambia Monitor](https://www.zambiamonitor.com/?p=85372)). Yet nearly **8 in 10 Zambians** say they were targeted by digital fraud in the past year, and mobile-money scams cost more than **K120m** a year ([TechAfrica News](https://techafricanews.com/2025/09/17/zambia-moves-to-secure-digital-economy-with-nationwide-fraud-awareness-drive/)). The classic local script is the "sent by mistake" reversal, where someone persuades the victim to send money themselves ([Times of Zambia](https://www.times.co.zm/?p=115163)). Victims stay on the platforms. One told a reporter "I am just more careful now" ([Global Press Journal](https://globalpressjournal.com/africa/zambia/zambia-scams-rise-mobile-money-booms/)). So the audience is vigilant, not avoidant. Students will pay if the process feels controlled and reversible, and they will walk away at the first thing that looks off.

The price also needs honest framing. **K199 is not small for this audience.** Ordinary bed spaces near UNZA and Levy are advertised at roughly **K1,000 to K1,500 a month** ([Zimcompass listings](https://zambia.zimcompass.com/boarding-houses); [Cavendish list](https://www.cavendishza.org/hostel-accommodation-available/)). HELSB's meal allowance has been reported at **K750 a month** ([Zambia Monitor](https://www.zambiamonitor.com/higher-education-loans-and-scholarships-board-raises-meal-allowance-for-students/)). On those figures K199 is about a quarter of a month's food money and 13–20% of a month's rent. Words like "small fee", "just K199" or "only" will sound dismissive to the student who has to find it. The better comparison is the loss the fee guards against, a deposit of K1,000 or more paid to someone who doesn't own the room, not the fee's smallness.

Three findings from the psychology of trust turn this context into design rules. First, a new brand with no reputation relies most on **structural assurance**, the belief that "protective structures, such as guarantees, are in place" ([McKnight et al.](https://www.site.uottawa.ca/~nelkadri/CSI5389/Papers/48-Distrust%20and%20Trust.pdf); [UCL summary](https://verdi.cs.ucl.ac.uk/constructDB/publications/mcknight-impact-2002.html)). For Instayhomes that is Tenant Protection plus explained verification. Second, an element only builds credibility if it is both noticed and understood ([NN/g on Prominence-Interpretation Theory](https://www.nngroup.com/articles/prominence-interpretation-theory/)). A protection promise that sits in the FAQ, or a "Verified" badge that nobody can tap to see what was checked, does nothing. Third, fees feel fair when they are disclosed early and justified by a cost the buyer can picture. They feel exploitative when they seem to profit from someone's urgency ([Kahneman, Knetsch & Thaler 1986](https://www.jstor.org/stable/1815112); [Xia, Monroe & Cox 2004](https://experts.illinois.edu/en/publications/the-price-is-unfair-a-conceptual-framework-of-price-fairness-perc/)). NN/g found that hidden rates and gated information made users leave sites they judged "not open enough" ([NN/g](https://www.nngroup.com/articles/trustworthy-design/)).

## The foundation: know who you're talking to

### Mission, positioning and promise

The table below gives the core statements. Each one is written to stay inside the draft Terms (`src/lib/legal.ts:18-23`, `:46-48`, `:55-57`, `:72`). The Terms promise that a student is "eligible" for a full refund or free credit if a listing they contacted is fake, already taken or not as advertised, reported within 30 days. The student chooses which. Refunds go to the paying number, and liability is capped at the plan price.

| Element | Recommended wording | Why |
|---|---|---|
| Mission (internal) | Make sure students in Zambia never have to pay a stranger and hope, just to find a room near campus. | It names the real enemy (paying strangers on trust) instead of a vague "better housing". It also stays honest that Instayhomes connects students to landlords and does not house them. |
| Positioning statement | For students looking for a bed space or room near a Zambian university, especially first-years and those new to the city, and for the families who help pay, Instayhomes is where you find rooms from landlords we have checked, browse for free, and pay one fixed amount to Instayhomes (never to a stranger) to chat with all of them for 30 days. Unlike Facebook and WhatsApp groups, or agents who ask for viewing fees, if a listing you contacted turns out to be fake, taken or not as shown, you choose your money back or 30 free days. | First-years and out-of-province students have the least on-campus priority and the most time pressure ([Efficacy News, snippet](https://efficacynews.africa/2025/05/13/unza-students-accuse-management-of-corruption-in-bed-space-allocation/)). Naming the informal alternative makes the contrast concrete. No Zambian competitor found offers a named refund guarantee. "Verified landlords" is table stakes across MyBoardingHouse, UHL and UniHouse ([UHL](https://uhl.homes/); [MyBoardingHouse](https://www.myboardinghouse.pamwela.co.zm/)). |
| Brand promise | We check who you're talking to. If we get it wrong, you get your money back. | It pairs process proof with a money remedy, which is the Airbnb AirCover structure ([Airbnb](https://www.airbnb.com/trust/hosting)). "If we get it wrong" admits the platform can fail, so it doesn't overclaim. The full form always follows it: "If a listing you contacted turns out fake, taken or not as shown, tell us within your 30 days. Once we've checked, you choose: your full payment back to your mobile money, or 30 more days free." |
| Proof points (only where true) | Landlords show their NRC and proof they own or manage the home before they list (`src/routes/landlords.tsx:67-71`). You pay Instayhomes through a prompt on your own phone, and we never ask for your PIN (`src/routes/plans.tsx:487`). Rent and deposit go to the landlord only after you've seen the room (`src/lib/legal.ts:57`). | Specific, checkable claims beat superlatives, and guarantees with specific triggers and payouts are rated easier to claim ([McDougall et al. 1998](https://www.emerald.com/insight/content/doi/10.1108/08876049810226955/full/html); [Wirtz & Kum 2001](https://emeraldinsight.com/insight/content/doi/10.1108/EUM0000000005507/full/html)). |

The weakest wording in the current foundation is the conditional. The research says hedges such as "you may be eligible" read as probabilistic insurance, which people strongly dislike. A small step from "probably" to "certainly" is worth far more than the same step in the middle of the range ([Kahneman & Tversky 1979](https://www.jstor.org/stable/1914185)). The Terms still require a review. The way through is to make the *trigger* conditional and the *outcome* certain: "**If we confirm** it was fake, taken or not as shown, **you get** your K199 back." That sentence is binary, active and true. It replaces "you're eligible for", which the site currently uses as a hedge at the moment students most need certainty. It also reflects Monzo's rule that the passive voice hides who is responsible ([Slab: Monzo tone of voice](https://slab.com/library/examples/monzo-tone-of-voice)).

### Core idea and line

The core idea is **"know who you're talking to."** The student's real fear is not the room. It is the stranger on the other end of a WhatsApp number. Joe Gebbia describes Airbnb's job as designing against "stranger-danger bias" ([TED transcript](https://www.ted.com/talks/joe_gebbia_how_airbnb_designs_for_trust/transcript)). BlaBlaCar's commissioned survey of 18,289 members found trust in members with full profiles at 4.3/5, against 1.0 for strangers ([BlaBlaCar, Entering the Trust Age](https://blog.blablacar.com/trust)). Everything Instayhomes sells, including checked landlords, full profiles, a fee paid to a company and a remedy if things go wrong, turns a stranger into someone you know enough about to message. The idea also explains the fee better than "access" does. You are paying for a conversation where you know who's on the other end, not for a phone number.

| Line | Use | Rationale | Risk |
|---|---|---|---|
| **Know who you're talking to.** (recommended master line) | Home hero kicker, social, stickers, landlord profile header | It names the fear without saying "scam". It fits the verification story and works for students and parents. It's short enough to repeat by word of mouth, which is how trust travels here ([SafeBoda: referrals were the top channel](https://theafricaplaybook.substack.com/p/the-price-of-trust)). | It needs proof right next to it (what we check). Otherwise it becomes an empty claim. |
| **See it first. Pay rent after.** (recommended safety line) | Listing page, chat prefill footer, guides, campus posters | It turns the Terms' own advice (`src/lib/legal.ts:57`) and Mulungushi's warning into a habit the brand owns. It positions Instayhomes as on the student's side, even against bad landlords. | None on compliance. It's advice, not a promise. |
| Real, or your money back. | Paywall headline, A/B candidate | It hits the certainty effect hardest, and it's the pay-on-delivery logic in one phrase ([Jumia, up to 75% pay-on-delivery](https://techpoint.africa/general/jumia-may-not-kill-pay-delivery-anytime-soon/)). | It only stays compliant with the full condition right below it ("fake, taken or not as shown, within 30 days, once we've checked"). It must never appear alone in ads. |
| Checked landlords. No strangers. | Search page, Facebook ads | Very clear contrast with Facebook groups. | "No strangers" stretches the truth, since a checked landlord is still someone you don't know. Test it. |
| *Pezani nyumba na Instayhomes* ("find a house with Instayhomes", Nyanja) | Lusaka-only social and radio | It echoes MTN's established "X na MoMo" pattern ("Wina Nyumba na MoMo", "Kwanisa na MoMo") ([MTN Zambia](https://www.mtn.zm/promotions-rewards-and-offers-for-mtn-mobile-money-limited/); [IT News Africa](https://www.itnewsafrica.com/2025/07/mtn-mobile-money-zambia-jumo-launch-overdraft-service-kwanisa-na-momo/)). | **Unverified grammar and tone.** It leaves out Copperbelt, Tonga and Lozi speakers. A native speaker must check it before use. |

The current closing line "The endless hunt is over" (`src/routes/index.tsx:225`) should go. It is an unprovable claim of the "find your dream place" type, and it doesn't use the trust story.

## Name the fee for what it buys and the protection for what it covers

### Retire "unlock", "access" and the padlock

"Unlock" is the site's main paywall verb. It appears about **25 times in user-facing copy across 14 files**, and it sits alongside lock icons, a masked number ("enough to look real, not enough to use", `src/routes/listing.tsx:807-838`) and "30 days of access" (`src/lib/plus.ts:8`). Put together, that tells the student they are paying to get a phone number, which is the inspection-fee and credit-report scam pattern. Prepayment research says paying ahead hurts less when the buyer pictures what they will *do* with it ([Prelec & Loewenstein 1998](https://ideas.repec.org/a/inm/ormksc/v17y1998i1p4-28.html)). The fee should be named for the next 30 days of chats, not for a barrier. Fairness research says a substantive reason is needed for a meaningful ask. A placebo reason works only for small requests ([Langer et al. 1978](https://jamesclear.com/wp-content/uploads/2015/03/copy-machine-study-ellen-langer.pdf)). So every fee surface needs a short "why we charge" line based on costs the student can picture.

The recommended name is **"Chat Pass"**, described in full as "30 days of chats with every checked landlord". "Instayhomes Plus" should be retired over time. "Plus" suggests the free tier is lesser, which works against "browsing is always free". It also says nothing about what the money buys, and the word "Plus" appears so often (171 raw hits) that it has become a state label ("No Plus yet") rather than a benefit. "Pass" is a time-boxed, prepaid, consumable idea, which is how students already think about bundles and data. Whether "Chat Pass" beats "Plus" is an inference, not tested evidence, so it is one of the first A/B tests in the validation table. Plan names should follow the same logic. "Self-service" is SaaS language. **"On your own" (K199)** and **"With our help" (K399)** say what each plan is. International stays "Moving from abroad".

Choose one anchor. Headlines say "from K199", yet pricing and checkout badge K399 as "Recommended" (`src/routes/pricing.tsx:96`, `src/routes/plans.tsx:312`), and the code defaults checkout to Self-service (`src/routes/plans.tsx:44`). When a student comes in on K199 and lands on a recommended K399, it looks like the upsell move that scam-wary buyers watch for. Reference-price research says a deal feels bad when it breaks the expected price ([Thaler 1985](https://pubsonline.informs.org/doi/10.1287/mksc.4.3.199)). Lead with K199 everywhere, default to it, and present K399 as "if you'd rather we shortlist and book viewings for you", with no "Recommended" badge unless a test shows it helps. Write the price as Wave does: one number, one period, nothing hidden. Wave's flat, stated "1%" became the brand and forced incumbents to match ([TechCabal](https://techcabal.com/2021/09/07/how-wave-became-francophone-africas-first-unicorn-startup/); [Rest of World](https://restofworld.org/2022/how-wave-is-disrupting-francophone-africas-mobile-money-market/)).

### Rescope Tenant Protection so the name doesn't overpromise

Tenant Protection is the strongest asset on the site. It follows the proven pattern of a branded protection name plus named failure cases (eBay's Money Back Guarantee, Etsy Purchase Protection) ([eBay](https://www.ebay.com/help/policies/ebay-money-back-guarantee-policy/ebay-money-back-guarantee-policy?id=4210); [Rework comparison](https://resources.rework.com/libraries/marketplace-growth/marketplace-guarantees)). eBay's buyer protection is one of the few guarantees with academic evidence of efficiency gains ([CMU paper](https://www.andrew.cmu.edu/user/msaeedi/etrs_hsss.pdf)). Lenient return policies reliably lower perceived risk, and they help most when other trust cues, such as reviews or a known brand, are weak, which describes Instayhomes today ([Janakiraman et al. meta-analysis via AMA](https://www.ama.org/2017/09/20/lenient-return-policies-can-increase-sales/); [JSM 2020](https://emerald.com/insight/content/doi/10.1108/JSM-09-2019-0340/full/html)). A guarantee also signals quality, because only sellers who expect few claims can afford one ([Moorthy & Srinivasan 1995](https://pubsonline.informs.org/doi/fpi/10.1287/mksc.14.4.442)).

The problem is the word "Tenant". The student isn't a tenant yet when they pay, and the cover protects the **plan fee**, not the tenancy. The Terms say plainly that the rental agreement "is between you and the landlord, not us" (`src/lib/legal.ts:21`, `:57`). The sheet's accessibility label even says it covers "what Instayhomes does for you if something goes wrong with your rental" (`src/components/tenant-protection.tsx:69`). A student who loses a K1,500 deposit to a landlord could reasonably believe "Tenant Protection" covered it. The Andreoni experiments show that buyers act on a promise as if it binds, so a promise read too broadly and then refused is a serious betrayal ([Andreoni et al.](https://econweb.ucsd.edu/~jandreoni/WorkingPapers/Satisfaction20171028.pdf)). There are two compliant options. The first is to keep the name and always attach a scope line: "Tenant Protection covers your Chat Pass: if a home you contacted is fake, taken or not as shown, get your money back or 30 free days." The second, recommended for testing, is to rename it **"Money-back Promise"**. That says exactly what it is, uses "promise" rather than the banned "guarantee", and passes on by word of mouth in one sentence: "if it's fake or taken, you get your money back." Either way, the remedy "free unlock credit" becomes **"30 free days"**. That fixes the inherited verb and the three-way wording drift between "a new 30 days of access" (`src/lib/legal.ts:47`), "30 more days of Plus added" (`src/components/claim-status.tsx:26`) and "added straight away once approved" (`src/routes/claim.tsx:257`).

Insurance-framing research warns against calling the *fee* "protection". People value vivid, specific cover ([Johnson et al. 1993](https://econpapers.repec.org/RePEc:kap:jrisku:v:7:y:1993:i:1:p:35-51)), but when the fee itself is the protection, it suggests paying to be shielded from a danger the platform controls. That is the protection-racket reading. The structure should be "the fee buys chats, and the promise comes with it". Two design notes follow. The protection sheet is drawn in full brand red (`src/components/tenant-protection.tsx:74`, `:109`), and red is also the colour of alarm and of every CTA. Move protection to the blue already used for verification, or to a calm neutral, and test it. Also tie landlord consequences to claims in public ("landlords with confirmed fake listings are removed"), because models of buyer protection show it can attract low-quality sellers when they bear no cost ([Rework summary of Cai et al.](https://resources.rework.com/libraries/marketplace-growth/marketplace-guarantees)).

### Vocabulary

| Use | Instead of (banned or restricted) | Reason |
|---|---|---|
| chat, message, talk to, ask about this room | unlock, unlocked, unlocks | "Unlock" frames the fee as a toll on a phone number, which is the viewing-fee pattern (`src/lib/guides-content.ts:72-73`). |
| Chat Pass, 30 days of chats | access fee, access, access period, Plus (over time) | "Access fee" (`src/components/tenant-protection.tsx:14`) is the only place the product is called a fee, and it sounds like an inspection fee ([Lagos declared inspection fees illegal](https://www.legit.ng/business-economy/industry/1651202-lagos-state-declares-caution-fee-inspection-cost-illegal-advocate-rent-reduction)). |
| your payment, your K199 / K399, what you paid us | fee (alone), charge, premium, subscription (except "no subscription") | Use the plain amount. "Fee" next to "landlord" sounds like an agent. |
| money back, refund, 30 free days | free unlock credit, guaranteed refund, instant refund | Wording consistent with the Terms. "Guaranteed" goes beyond "eligible". |
| if we confirm, once we've checked, you choose | guaranteed, 100%, always, never (about listings), may be eligible, subject to, at our discretion | Certain outcome, honest trigger ([certainty effect](https://www.jstor.org/stable/1914185)). |
| checked landlord, we checked their NRC and proof they own or manage the home | verified (unexplained), Tenant verified, trusted, vetted, legit | An unexplained badge gets noticed but not understood ([NN/g PIT](https://www.nngroup.com/articles/prominence-interpretation-theory/)). "Tenant verified" mislabels the landlord check (`src/components/verified-badge.tsx:19`). |
| bed space, boarding house, hostel, self-contained, near UNZA / CBU / Levy / Mulungushi | home away from home, dream home, perfect place, affordable (without a price) | Competitor clichés ([Ndofi](https://ndofi.com/); [UHL](https://uhl.homes/)). Students' real vocabulary is product terms. |
| K199 (always the full figure), per 30 days | just, only, small fee, cheap | K199 is about a quarter of a monthly meal allowance. |
| see it first, view before you pay rent | book now, secure your room, rooms go fast, only 2 left | Urgency next to a fee reads as exploiting need ([dual entitlement](https://www.jstor.org/stable/1815112)). |
| our team, [named person] from Instayhomes | agent (for staff), middle-man, ba agent | "Agent" carries the unlicensed-broker stigma. Use "Instayhomes helper" for the Assisted role. |
| report, tell us | claim (in UI), dispute, ticket | The UI already says "Ask for a refund or credit". Keep that human phrasing. |
| safe(r) way to look, checked | safe and secure, scam-free, no fake listings, hassle-free, seamless, Zambia's #1 | Unprovable, and contradicted by the existence of the refund scheme itself. |

## Personality and voice: the third-year who has seen every trick

The brand personality is **the third-year student from your area who has already survived the hunt**. They know the tricks (the "landlord out of town" deposit, the viewing fee, the photo that isn't the room), they tell you straight what something costs and what can go wrong, they are firmly on your side, and they don't talk down to you or your parents. This persona fits better than "friendly tech brand" for two reasons. Trust in this market moves through people and communities: agents, roadshows, local languages ([GSMA](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/wp-content/uploads/2024/01/Womens-Trust-of-Mobile-Money-and-Agents-in-Nigeria-and-Senegal.pdf); [TechAfrica News](https://techafricanews.com/2025/09/17/zambia-moves-to-secure-digital-economy-with-nationwide-fraud-awareness-drive/)). And the most protective copy on the site is already this voice: the scam guide's "If the mobile money account is in someone else's name, stop" (`src/lib/guides-content.ts:50-89`). The existing tone (second person, contractions, short sentences, "our team") is the right base (`src/components/report-home.tsx:68`, `src/components/contact-landlord.tsx:95`).

| We are | But not | In practice |
|---|---|---|
| Straight about money | Apologetic or salesy | Say "K199 for 30 days" before asking for anything. Never "just" or "only". |
| Protective | Paranoid or preachy | Teach one scam sign at the moment it matters, not a wall of warnings. |
| Accountable | Legalistic | "We'll check within 2 working days and message you", not "Requests are subject to review". |
| Local | Slangy or tribal | Use campus names, areas, kwacha, MoMo and Airtel. Greetings only in social and WhatsApp. |
| Warm | Childish | No emoji in payment or refund screens. One light touch in success states at most. |
| Confident about what we check | Boastful about what we can't control | "We checked this landlord's NRC", never "Every home is real". |

These pairs follow Kate Kiefer Lee's "X but not Y" method, and voice stays constant while tone shifts with the reader's emotional state ([UX Magazine](https://uxmag.com/articles/tone-and-voice-showing-your-users-that-you-care); [Mailchimp](https://styleguide.mailchimp.com/voice-and-tone/)). The table below sets the tone shift for each moment.

| Moment | Student's state | Tone | Rule |
|---|---|---|---|
| Browsing | Curious, comparing | Light, factual | Price and distance first. No mention of the fee except one quiet line. |
| Paywall | Suspicious: "is this the scam?" | Calm, specific, fear-naming | Name the worry once. Then say what the money buys, why we charge, and what happens if it's wrong. |
| Checkout / MoMo prompt | Peak risk ([Baymard: concern spikes at the payment fields](https://baymard.com/blog/perceived-security-of-payment-form)) | Plain, step-by-step | Merchant name, PIN reassurance, "nothing charged" states, and the promise inside the payment panel. |
| Payment failed | Anxious about lost money | Reassuring, precise | Lead with "Nothing was charged" (already good, `src/routes/plans.tsx:729-759`). |
| Reporting a bad listing | Angry, maybe out of money | Serious, on their side | Thank them, give the exact next step and the time, and tell them not to pay the landlord anything more. |
| Refund decision | Waiting to be believed | Direct, respectful | Say yes plainly. Say no with the reason and a way to send more proof. |
| Parents | Worried, paying from afar | Respectful, slightly more formal | Explain checks and "see it first". Offer sharing. |

| Do | Don't |
|---|---|
| "Chat with every checked landlord for 30 days. K199, paid to Instayhomes on your phone." | "Unlock every landlord with Plus!" |
| "If we confirm the room was already taken, you get your K199 back." | "You may be eligible for a refund, subject to review." |
| "We checked Joseph's NRC and proof he manages this house. Still, see the room before you pay rent." | "Every home here is real." |
| "Worried that paying to chat is a scam? Fair question. Here's where your K199 goes." | "100% safe. Zero scams." |
| "Our team answers on WhatsApp, Monday to Saturday, 8am to 8pm." | "We're here for you 24/7!" |
| "Don't pay the landlord anything more while we check." | "Please be advised that payments made to third parties are not covered." |
| "Bwanji UNZA! Rooms near Great East Road are up." (Lusaka social only) | "Iwe! Don't miss out!" (any surface) |

### Local language: what's safe, what's not, what's unverified

The documented style of urban Zambian speech is English mixed with town Nyanja or Bemba as a natural amalgam, not a gimmick ([Cambridge, Lusaka neighbourhoods study](https://www.cambridge.org/core/books/english-around-the-world/social-significance-of-language-use-and-language-choice-in-a-zambian-urban-setting-an-empirical-study-of-three-neighbourhoods-in-lusaka/2F1AFFCB225F6E9FA3DBB23F93D8574B)), and slang works as an in-group marker ([ResearchGate snippet](https://www.researchgate.net/publication/251622306_Language_Behavior_in_Lusaka_The_Use_of_Nyanja_Slang)). Two rules follow. **Transactional, legal and refund screens stay in plain English with no slang.** Local language goes into social, WhatsApp greetings and campus campaigns, matched to region: Nyanja greetings for Lusaka, Bemba for Copperbelt. Whole sentences in Nyanja or Bemba would exclude Tonga, Lozi and Tumbuka speakers at the same universities. Cross-language false friends are a real risk ([Lusaka Times](https://www.lusakatimes.com/2024/04/26/tumbuka/)).

| Term | Status | Guidance |
|---|---|---|
| Bwanji / Muli bwanji / "bwa'?", Bwino (Lusaka); Shani / Uli shani (Copperbelt) | Standard greetings, high confidence ([Nyanja Word of the Week](http://nyanjawordoftheweek.blogspot.com/2011/10/nyanja-word-of-week-2-bwino.html)) | Safe in WhatsApp openers and social. Regional match required. |
| Kopala | Copperbelt identity, high confidence ([Wikipedia](https://Www.Wikipedia.org/wiki/Copperbelt_Province)) | Good for CBU-specific pride campaigns. |
| boi, kucheza, zali | Crowd dictionary, medium confidence ([Africtionary](https://africtionary.com/slang/zambia)) | Social posts only, after a student check. "Zali" (K100 note) could work in money-saving copy. |
| salt sana | Current, but became a political rally phrase in Feb 2026 ([Zambian Observer](https://zambianobserver.com/the-meaning-of-salt-sana/)) | Avoid. Partisan associations. |
| guza, kembo | Objectifying / insult | Ban. |
| iwe | Means "you", but tone can be blunt | Ban as a form of address. |
| ba- (e.g. "ba landlord"), mwaice, manje, sure, now now, this side, ka- | **Unverified** in this research | Do not use until students validate them. |
| Pezani nyumba na Instayhomes | Pattern borrowed from MTN, grammar unverified | Native-speaker check first. |
| "kaboza", "ba agent" for informal brokers | **No evidence found** | Do not use. |

## Page-by-page messaging and microcopy

Every surface below carries the same four parts: the price stated in full, what it buys, why we charge, and the promise with its trigger. The current site's strongest material (no PIN, "Nothing has been charged", "You won't be charged twice", `src/routes/plans.tsx:458-487`) stays. The rewrites focus on removing "unlock", scoping the promise, and putting it where the risk is felt. Placeholders in square brackets need founder facts.

### Home (`src/routes/index.tsx`, `src/components/how-it-works.tsx`)

The hero has to show the fee and the promise before sign-up. Upfront disclosure is one of NN/g's four cross-cultural trust factors ([NN/g](https://www.nngroup.com/articles/trustworthy-design/)), and "browse free" works like Jumia's cash option: it lets students judge value before paying ([Jumia](https://group.jumia.com/business/pay)).

| Slot | Current | Recommended |
|---|---|---|
| Kicker | none | Know who you're talking to. |
| H1 | Student accommodation near your university | Rooms near your campus, from landlords we've checked |
| Sub | "...Unlock and chat with them on WhatsApp." (`:133`) | Browse every room free. When you're ready, K199 lets you chat with every checked landlord for 30 days. Fake, taken or not as shown? Get your money back. |
| Trust link | Covered by Tenant Protection (`:138`) | How we check landlords · Our money-back promise |
| How it works step 2 | "One payment unlocks every landlord" (`how-it-works.tsx:24`) | One payment. Every checked landlord. 30 days. |
| Step 2 visual | Lock + "Every landlord unlocked" (`:318-353`) | Chat bubbles + "Chat with all of them for 30 days" |
| Step 3 | "...only pay rent once you've seen it." | See it first. Pay rent after. (keep the body) |
| New band | none | Paying to chat sounds like a scam. Here's why it isn't. You pay Instayhomes, a registered company [PACRA no.], through a prompt on your own phone, never a person's number. The money pays for the team that checks every landlord. If we get one wrong, you get it back. |
| Closing | "The endless hunt is over" | Find it here. See it first. Then move in. |

The fear-naming band is an inference, not tested evidence. Guarantees help most when the risk is already on the buyer's mind. A guarantee that raises a risk nobody was thinking about has backfired in practitioner tests ([Conversion.com podcast, anecdotal](https://conversion.com/?p=8751)). Here the risk is already on everyone's mind, which supports naming it. A/B test it.

### First-visit stories (`src/components/welcome-stories.tsx`)

The overlay can only be closed from the last slide. That is a forced gate, and NN/g found gated content damages trust ([NN/g](https://www.nngroup.com/articles/trustworthy-design/)). Allow skipping from slide 1. Rewrite slide 1 as "WE CHECK EVERY / LANDLORD FIRST" with the lead "We check each landlord's NRC and proof they own or manage the home before it goes live. Never pay anyone a viewing fee." Slide 3 becomes "FAKE OR TAKEN? / YOUR MONEY BACK." with the body "If a home you contacted turns out fake, already taken or not as shown, tell us within your 30 days. Once we've checked, you choose: your payment back to your mobile money, or 30 free days." Drop the "Bad experience" row. Slide 4's ticks become "Prices and photos come from the landlord, and we check them before listing", "Landlords update availability, and you can report a home that's gone", and "Browse every home free, no account needed".

### Pricing and plans (`src/routes/pricing.tsx`)

| Slot | Recommended |
|---|---|
| H1 | One payment. / No subscription. (keep; it's good) |
| Sub | Browse free. Pay K199 once, on your phone, to chat with every checked landlord for 30 days. It ends by itself. We never charge you again. |
| Plan cards | **On your own, K199**: "Chat with every checked landlord for 30 days, first message written for you." **With our help, K399**: "Same 30 days, plus an Instayhomes helper shortlists rooms and sets up viewings." **Moving from abroad, $50**: "One person helps you choose. Invoiced after you pick a home." No "Recommended" badge by default. |
| Per-card promise | On the K199/K399 cards: "Money back if a home you contacted is fake, taken or not as shown." On International: state its own terms once founders define them, or say nothing. |
| Why we charge | Landlords [list free / pay X — confirm]. Your K199 pays for the people who check landlords' NRCs and ownership papers, take down homes that break our rules, and answer you on WhatsApp. |
| Value framing | About K6.60 a day for 30 days. Compare that with a K1,000 deposit lost to someone who doesn't own the room. |
| Pay with | MTN MoMo, Airtel Money [and Zamtel Kwacha, if supported] with equal visual weight. Market-share data conflict, and students switch SIMs ([PwC Zambia](https://www.pwc.com/zm/en/assets/pdf/telecommunications-report-2025.pdf)). |

The "why we charge" line uses dual entitlement: a price passed on from visible costs reads as fair ([Kahneman et al.](https://www.jstor.org/stable/1815112)). It also answers the landlord-side gap the audit found. The site never says who pays what on the landlord side (`src/routes/landlords.tsx`, no fee/commission/pay matches). In a trust-first brand, a one-sided money flow left unexplained invites the suspicion that students fund everything.

### Listing (`src/routes/listing.tsx`)

| Slot | Current | Recommended |
|---|---|---|
| Trust pair | "Tenant verified" + "Covered by Tenant Protection" (`:429-430`, `:532-533`) | **Checked landlord** (tap: "We saw Joseph's NRC and proof he manages this house · Checked [date]") + **Money-back promise** (tap: three triggers, 30 days) |
| Landlord row | masked number + lock, aria "Unlocks with Plus" (`:807-838`) | "Listed by Joseph · Checked landlord · [n] years on Instayhomes". Number shown as "Shown when you have a Chat Pass", chat icon instead of padlock. |
| Price card hint | "One Plus payment unlocks every landlord" | K199 · 30 days of chats with every checked landlord · Money back if it's fake, taken or not as shown |
| Safety line | "Move-in date, length of stay and viewing are agreed with the landlord in the chat." | Keep, and add: "See it first. Never pay rent or a deposit before a viewing." |
| Meta description | "...Verified landlord, covered by Tenant Protection." (`:79`) | "...from K[price] a month. Checked landlord. Browse free." |
| Report prompt | keep "Something not right?" | Add "Paid for a Chat Pass? If we confirm the problem, you get your money back or 30 free days." |

Dated, explained verification turns an unreadable badge into one people understand. Seals work through recognition and explanation, not substance ([Kimery & McCord: 71% had never seen the seals](https://aisel.aisnet.org/jitta/vol4/iss2/7); [Baymard](https://baymard.com/blog/site-seal-trust)). BlaBlaCar's evidence says full profiles close most of the stranger gap. **Founders must confirm what verification actually involves.** The current copy contradicts itself between "vet every landlord and check property photos" (`src/lib/legal.ts:55`), "confirms who owns the home" (`src/routes/help.tsx:167`) and "own or manage" (`src/routes/landlords.tsx:43`). Don't claim "property visited" unless it happens.

### Contact paywall (`src/components/contact-landlord.tsx`, `src/routes/plans.tsx:283`)

Today "Chat with landlord" sends a student with no plan straight to /plans with no explanation (`src/components/contact-landlord.tsx:39-44`). Add a one-screen sheet first. Under Prominence-Interpretation Theory this is the moment the promise must be both seen and understood.

> **Chat with Joseph and every checked landlord for 30 days**
> K199, paid to Instayhomes on your phone. Never to a person's number.
> ✓ Message as many landlords as you like until [date]
> ✓ Your first message is written for you
> ✓ Fake, already taken or not as shown? Tell us within 30 days. Once we've checked, get your K199 back or 30 free days. You choose.
> *Why is there a fee?* It pays for the team that checks landlords before they list. [Landlords list free.]
> [Get a Chat Pass · K199]  [Keep browsing free]
> Rent and deposit go to the landlord, only after you've seen the room.

The context card "Unlock chat with the landlord of" becomes "You're getting in touch about: [home]".

### Checkout (`src/routes/plans.tsx`)

Baymard's study of 1,026 users found concern peaks at the payment fields. It recommends enclosing them and placing reassurance *inside* that area, and newer brands need this more ([Baymard](https://baymard.com/blog/perceived-security-of-payment-form)). Most authorised-push fraud persuades victims to send money themselves ([GSMA fraud typologies](https://www.gsma.com/mobilefordevelopment/wp-content/uploads/2024/03/GSMA-Fraud-Typologies-04-03-24.pdf)), so the single most protective message is about *who* the student is paying.

| Slot | Recommended microcopy |
|---|---|
| Inside the payment panel | You'll get a prompt from [MTN MoMo / Airtel Money] that says **[exact merchant name]**. Approve it with your PIN on your own phone. Instayhomes never sees or asks for your PIN. (keep `:487`) |
| Never-ask line | We will never call or WhatsApp you asking to reverse a payment or send money to a number. |
| Promise inside the panel | Money-back promise: if a home you contact is fake, taken or not as shown, tell us within 30 days. Once we've checked, you choose your refund or 30 free days. |
| Consent | By paying you agree to the Chat Pass terms. K199 is everything. No other fees. (link the real refund policy; `:479-480` is a placeholder) |
| Pending / offline / failed | Keep the current copy. "Nothing was charged" and "You won't be charged twice" are exactly right. |
| Success | Payment received · K199 from +260 [phone] · Ref [ref] · Your Chat Pass runs until [date]. It ends by itself. |
| Renew | "Renew Instayhomes Plus" → "Get another 30 days" |

### Help and claim (`src/routes/help.tsx`, `src/routes/claim.tsx`, `src/components/claim-status.tsx`)

Specific guarantees with a clear payout are rated easier to claim, and ease of claiming is what lowers perceived risk ([McDougall et al.](https://www.emerald.com/insight/content/doi/10.1108/08876049810226955/full/html)). Wave's leadership credits complaint handling for its trust ([African Business](https://african.business/2023/04/technology-information/senegal-is-experiencing-mobile-money-revolution-says-waves-west-africa-director)). Keep the claim form's three grounds and its "Ask for your money back" framing, and fix the scope everywhere else.

| Slot | Recommended |
|---|---|
| Help FAQ "Can I get a refund?" | Yes, if a home you contacted turned out fake, already taken or not as shown. Tell us within your 30 days. We'll check within [2 working days] and message you on WhatsApp. If we confirm it, you choose: your full payment back to the number you paid from, or 30 free days. |
| Help FAQ "What does it cover?" | Your Chat Pass payment, in three cases: fake, already taken, not as shown. It doesn't cover rent or deposits you pay a landlord, which is why we say see it first. Had a bad experience with a landlord that isn't one of these? Report it. We'll look into it and can remove landlords who break our rules. |
| Claim H1 | Ask for your money back |
| Remedy option | "Free unlock credit" → **30 free days**: "Another 30 days of chats, added as soon as we approve." |
| Confirmation | Keep "Don't pay the landlord anything more while we check." It's the best line on the site. |
| Declined | "We couldn't confirm the problem" + "Send screenshots or receipts and we'll look again." Add a named person: "— Chanda, Instayhomes support" (if real). |

### Landlord page (`src/routes/landlords.tsx`)

The landlord pitch, "No middle-man between you and your tenant" (`:63`), sits awkwardly next to students paying Instayhomes to reach those same landlords. Reframe it around the shared benefit of trust. H1: "Rent to students who already trust you." Why list: "A checked badge students can tap to see what we checked", "Students near your campus, already searching", "They message you directly on WhatsApp." The page must state the landlord price [free / X, founders to confirm]. It should also state obligations in public, so students see them too: "Listed rent, deposit and move-in date must be honoured. Homes reported and confirmed fake or not as shown come down, and dishonest landlords are removed." This puts the Terms' landlord rules (`src/lib/legal.ts:56`) where landlords will read them, and it answers the buyer-protection caveat that sellers should bear the cost of bad listings.

## Sixteen current claims overpromise the draft Terms

The safe ceiling is the Terms wording: "eligible", three grounds, within 30 days, the student's choice of refund or credit, refund to the paying number, landlords "must honour" listed terms, dishonest landlords banned, "we can't guarantee every detail of every home", and liability capped at the plan price (`src/lib/legal.ts:18-23`, `:46-48`, `:55-57`, `:72`). The Terms are a draft that "a lawyer must review before launch" (`src/lib/legal.ts:2-10`). Both the copy and the Terms need the lawyer.

| # | File : line | Current copy | Problem | Compliant rewrite |
|---|---|---|---|---|
| 1 | `src/components/tenant-protection.tsx:14` | "Guaranteed access-fee refund" | "Guaranteed" vs "eligible"/"we'll review". The heading contradicts its own body. "Access fee" is a banned framing. | Money back if it's fake, taken or not as shown |
| 2 | `src/components/welcome-stories.tsx:42` | "EVERY HOME / HERE IS REAL" | Terms: "can't guarantee every detail of every home". The refund scheme assumes fakes exist. | WE CHECK EVERY / LANDLORD FIRST |
| 3 | `src/components/welcome-stories.tsx:43` | 'No fake listings, no agents asking for "viewing fees".' | Absolute claim about listings and third parties. | We check every landlord before their home goes live. Never pay anyone a viewing fee. If someone asks, report it. |
| 4 | `src/components/welcome-stories.tsx:54` | "WENT WRONG? / GET A REFUND." | Unconditional. Terms limit it to three grounds within 30 days, after review. | FAKE OR TAKEN? / YOUR MONEY BACK. + the condition line |
| 5 | `src/components/welcome-stories.tsx:127` | "Bad experience with a landlord? Report it. We step in, and you're eligible for a refund." | Ground not in the Terms or the claim form (`src/lib/activity.ts:71-75`). | Problem with a landlord? Report it. We look into every report and remove landlords who break our rules. |
| 6 | `src/components/welcome-stories.tsx:128` | "Our team is on WhatsApp whenever you need us" | Hours are Mon–Sat 8am–8pm (placeholder, `src/routes/help.tsx:37`). | Real people on WhatsApp, Monday to Saturday, 8am to 8pm. |
| 7 | `src/components/welcome-stories.tsx:258` (ticks) | "What you see is what's there: real photos, real prices" / "Availability kept up to date by the landlord" | Promises accuracy the Terms disclaim. Instayhomes doesn't control availability. | Photos and prices are checked before listing, and landlords must honour the listed price. Gone or different? Report it. |
| 8 | `src/routes/help.tsx:114-115` | "Homes that aren't as shown or are no longer available, and bad experiences with a landlord... It comes with every plan." | Adds a ground, and claims International cover the claim flow can't deliver (`src/routes/claim.tsx:57`, `:71`). | See the Help rewrite above. Scope it to the K199/K399 Chat Pass. |
| 9 | `src/components/welcome-stories.tsx:53`; `src/routes/pricing.tsx:127`; `src/routes/plans.tsx:583`; `src/routes/login.tsx:83` | "Tenant Protection, on every plan" / "Covered by Tenant Protection" on International / "Tenant Protection on every plan" | International is invoiced in USD, with no refund route defined. The Terms say "you pay once, by mobile money" (`src/lib/legal.ts:38-39`). | "Money-back promise on every Chat Pass". Define International cover in the Terms before claiming it. |
| 10 | `src/components/report-home.tsx:79` | "Tenant Protection gives you a full refund or free unlock credit." | Drops "eligible", review and window. | If we confirm it, you can get your money back or 30 free days. |
| 11 | `src/routes/about.tsx:39` | "Fake, taken or not as shown? Full refund or free unlock credit." | Unconditional, no window. | Fake, taken or not as shown? Tell us within 30 days. Once we've checked, money back or 30 free days. |
| 12 | `src/components/tenant-protection.tsx:69` and the name "Tenant Protection" | "What Instayhomes does for you if something goes wrong with your rental." | Implies tenancy cover. The Terms exclude the rental agreement (`src/lib/legal.ts:57`). | What happens if a home you contacted is fake, taken or not as shown. |
| 13 | `src/components/tenant-protection.tsx:22-23` | "No hidden price hikes" | Reads as a guarantee. The Terms only say landlords "must honour", with no remedy. | Listed prices are the rule: landlords must honour the rent, deposit and move-in date they list. Report any change. |
| 14 | `src/components/tenant-protection.tsx:26-27` | "Support when things go wrong" / "We keep a record of the landlords you contact..." | Promises open-ended support. The record-keeping isn't in the Privacy "what we collect" list (`src/lib/legal.ts:103-107`). | Remove the record claim, or add it to the Privacy policy first. Then: "We flag unfair lease terms and remove dishonest landlords." |
| 15 | `src/routes/help.tsx:167`; `src/routes/about.tsx:29` vs `src/lib/legal.ts:55` vs `src/routes/landlords.tsx:43` | "Our team confirms who owns the home" | Three different definitions of verification. "Owns" is stronger than "own or manage". | One definition everywhere: "We check each landlord's NRC and proof they own or manage the home, and review the photos, before it goes live." (Align the Terms.) |
| 16 | `src/components/verified-badge.tsx:19`; `src/routes/listing.tsx:429`, `:532` | "Tenant verified" | It mislabels a landlord check, and the Terms call it a "blue tick". | Checked landlord |

Several more items are not overpromises yet, but they will become ones if operations slip, because the Terms state no timeframe (`src/lib/legal.ts:48`). The response times are "within 2 hours" (`src/lib/plus.ts:209`, `src/routes/about.tsx:43`, `src/routes/landlords.tsx:156`), reports "within 24 hours" (`src/components/report-home.tsx:68`), claims "within 2 working days" (`src/routes/claim.tsx:192`), credit "added straight away once approved" (`src/routes/claim.tsx:257`), and payment networks that name Zamtel in some places but not others (`src/routes/pricing.tsx:40` vs `src/routes/help.tsx:136`). Publish a time only if the team can meet it during intake season, and write the same time into the Terms. In this market, speed of complaint handling is part of the trust story, and a missed promised time does more damage than an honest, longer one.

## What the evidence can't yet tell the founders

The psychology base is solid: prospect theory, certainty effects, guarantee signalling, return-policy meta-analysis, and fairness. But it is mostly Western, and some pieces are contested. Gal and Rucker argue loss aversion often disappears at small stakes ([JCP 2018](https://doi.org/10.1002/jcpy.1047)), and the zero-price effect varies across contexts ([Cambridge review](https://www.cambridge.org/core/product/62AF95538420785B6341938B196AB7E8/core-reader)). No study was found on how Zambian students, or African young adults, trust online marketplaces. No study tests a guarantee on a pay-to-contact fee. No study tests "protection" versus "access" naming. Practitioner tests of guarantees go both ways ([RevenueCat](https://www.revenuecat.com/blog/growth/money-back-guarantee)). Zambian scam documentation is thin. No Police or ZICTA statement specific to rental scams was found, and the "Facebook listing plus MoMo deposit" pattern is documented regionally but not confirmed in Zambian news. The Tanzanian figure that 98.8% of impersonation victims sent the money themselves came from a search summary and should not be quoted. Competitor pricing pages couldn't be fetched, so whether other Zambian platforms charge students is unknown. The landlord business model isn't in the codebase. The slang evidence is crowd-sourced and undated, and every item marked unverified above stays out of copy until students confirm it. The Stanford credibility guidelines were cited from memory in the source notes and should be checked against the primary page before anyone quotes them.

| Priority | What to validate | How | What would change |
|---|---|---|---|
| 1 | Does "paying to chat" read as a scam, and which explanation defuses it? | 8–12 interviews at UNZA, Levy, CBU and Mulungushi during intake. Show the current paywall vs the new paywall sheet. | The fear-naming band, the "why we charge" wording |
| 2 | "Unlock / Plus" vs "Chat / Chat Pass" | A/B test on the PlusHint and paywall. Metric: paywall-to-paid conversion and refund-request rate. | Product naming |
| 3 | "Tenant Protection + scope line" vs "Money-back Promise" | A/B test plus a comprehension check: "What does this cover?" Count students who wrongly think rent or deposit is covered. | Protection naming |
| 4 | K199 anchor with no badge vs K399 "Recommended" | Pricing-page A/B test. Measure revenue per visitor *and* trust survey scores. | Plan presentation |
| 5 | Master line | Five-second test of "Know who you're talking to" vs "Real, or your money back" vs "See it first. Pay rent after." | Hero and campaign line |
| 6 | Slang and greetings | A panel of 10+ students per region rates each term in the tables above (natural / cringe / offensive). Include *Pezani nyumba na Instayhomes*, ba-, manje, sure. | Social voice |
| 7 | Verification facts | Founders document exactly what is checked (NRC, ownership papers, visit, photos) and when. | Badge explainer, Terms §landlords |
| 8 | Merchant name on the MoMo and Airtel prompt | Test pay with each operator and screenshot it. | Checkout microcopy |
| 9 | Refund operations | Time real claims through the first intake. Set a published time only after that. | Help, claim and Terms timeframes |
| 10 | International cover, landlord pricing, PACRA number | Founder and lawyer decision | Pricing cards, footer, landlord page |
| 11 | Forced vs skippable first-visit stories | A/B test: bounce rate and paywall conversion | Onboarding |
| 12 | Parent sharing | Interviews with payers. Test a "Send this room to someone at home" link. | Listing CTA set |
| 13 | Protection colour (red vs blue) | Preference and comprehension test | Design tokens |

## Conclusion

The central insight is that Instayhomes' fee and its trust problem are the same thing. A pay-to-contact model in a market full of viewing-fee and deposit scams can't be made credible by sounding friendly. It becomes credible by visibly being the opposite of the scam. That means a named company instead of a person's number, a fixed amount stated up front, a reason students can picture, a trigger and remedy specific enough to repeat by word of mouth, and the honesty to say "if we get it wrong". Done this way, the fee becomes the proof. Only a platform that expects few fake listings can afford to promise money back. The overpromises in the current copy work against that proof. Each "every home is real" makes the first refund look like a broken promise instead of a kept one.

The second implication is operational. The brand foundation is only as strong as the refund desk behind it. Andreoni's finding that people trust promises as if they were binding works in both directions here. A fast, polite refund during the December–March intake will be retold in hostels and WhatsApp groups as evidence, and a slow or refused one will be retold as the scam people expected. The founders should treat the refund timeline, the verification definition and the merchant name on the prompt as brand decisions, settle them in the Terms first, and only then write the headline.
