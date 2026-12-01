# NammaSpot Product, Market & UX Strategy

**Version:** 1.0  
**Date:** 1 December 2026  
**Product:** NammaSpot — Local Seller Discovery + Digital Catalogue

## 1. Executive direction

NammaSpot should be positioned as the place where people discover independent local sellers, explore their catalogues, and contact them directly. It is not a checkout marketplace, an Amazon alternative, a seller website builder, or a generic business directory.

**Recommended positioning:**  
**Discover local. Explore the catalogue. Connect with the maker.**

The product promise has two sides:

- **For customers:** Find interesting local businesses and see what they actually offer before contacting them.
- **For sellers:** Get a simple, shareable catalogue and a chance to be discovered by people beyond existing followers.

Do not promise that NammaSpot will guarantee sales, customers, or search ranking.

## 2. Market landscape and competitive reality

The category is not empty. NammaSpot must differentiate through execution and a clear audience, not by claiming that catalogues, seller profiles, WhatsApp buttons, or local discovery are unique inventions.

| Alternative | What it is strong at | Gap NammaSpot can serve |
|---|---|---|
| Justdial / broad directories | Large-scale business search, contact details, ratings, rich listings | A more visual, product-first browsing experience for small independent sellers and makers |
| IndiaMART / B2B portals | Supplier discovery, bulk enquiries, structured business sourcing | Everyday local discovery, small-batch products, home businesses and direct customer contact |
| WhatsApp Business | Existing customer conversations and catalogue sharing | Discovery by people who do not already have the seller's number |
| Instagram | Visual storytelling, social reach and creator content | Structured catalogue browsing, categories, searchable products and stable seller information |
| Local discovery/catalogue platforms | Local listings, catalogues and direct seller contact | NammaSpot needs a distinctive local editorial identity, reliable freshness signals and low-friction seller onboarding |

**Important:** Some platforms already combine local discovery, catalogues and direct WhatsApp contact. Those capabilities alone are not a defensible differentiator. NammaSpot should win through a focused seller segment, better discovery quality, trustworthy information and a consistent customer experience.

## 3. Recommended differentiation

Build the product around five recognisable principles.

### A. Local-first discovery
- Make locality and city meaningful filters, not decorative labels.
- Show the seller's area clearly on every seller card.
- Use city/locality pages only when there is enough approved seller inventory to make them useful.
- Start with a few launch localities and expand based on seller density.
- Do not show a misleading "near me" experience if precise location permission or reliable coordinates are unavailable.

### B. Catalogue-first browsing
- Lead with real product images, names, prices where provided, and availability.
- Let customers move from a product to its seller in one clear action.
- Keep contact actions visible without adding cart, checkout, delivery or payment complexity.
- Give sellers simple catalogue organisation: category, product details, price, photos and availability.

### C. Trust that is earned and explained
- Separate "NammaSpot approved" from customer reviews and from seller popularity.
- Explain what approval means; do not imply a guarantee of product quality or transaction safety.
- Show last-updated/freshness information only when the underlying timestamp is reliable.
- Make business hours, temporary closures and seller contact details easy to find.
- Provide report/listing feedback and a visible moderation path.

### D. Seller-friendly simplicity
- Keep registration short, explain each required field, and show application status.
- Preserve the stated 1–24 hour review expectation, but label it as an estimate rather than a guaranteed SLA.
- Make the next action obvious after approval: complete profile, add catalogue items, preview, share.
- Use plain language and mobile-friendly inputs. Avoid technical words such as microsite, slug, metadata and storage bucket in seller-facing UI.

### E. A local editorial identity
- Curate collections such as "Made in Coimbatore", "Home bakers to discover", "Handmade gifts", "New this week" and seasonal local spotlights.
- Only publish collections that have real approved sellers behind them.
- Explain why a seller appears in a collection. Avoid pay-to-win ranking in ordinary search.
- Feature seller stories and maker context without turning the home page into an advertising wall.

## 4. Current product audit from the repository

The current app already has a useful foundation. It includes public Home, Explore, Categories, Featured and Saved routes; seller catalogue pages; product search; likes; seller registration and approval status; seller dashboard; QR/share tools; profile settings; opening hours and special-date updates; seller analytics; and admin controls for sellers, categories, featured placement, reviews, storage and seller features.

### Strengths to preserve
- Burgundy and cream brand identity.
- Catalogue and direct-contact model.
- Separate customer, seller and admin experiences.
- Responsive vertical dashboard navigation already implemented.
- Seller approval workflow and status visibility.
- QR/link sharing and basic source analytics.
- Seller-controlled hours and temporary updates.
- Admin moderation and storage controls.

### UX issues and opportunities identified in the current code
1. **Language mismatch:** Several UI labels say "seller websites". That sounds like a website builder and conflicts with the catalogue-first positioning. Use "seller catalogues" or "local sellers".
2. **Geography is too narrow in the home experience:** The home page has Chennai-specific labels and neighbourhood chips even though the intended market is Tamil Nadu. Make launch geography configurable and avoid implying statewide coverage before inventory exists.
3. **Home discovery is shallow:** The home page currently requests only a small seller preview. Add purposeful discovery sections when there is enough approved inventory: local picks, new catalogues, category collections and recently updated sellers.
4. **Search intent needs clarity:** Keep seller search and product search distinct, but use customer language and show active filters, result counts and useful empty states.
5. **Trust needs context:** Approval, verification, customer ratings and featured placement must be visually and verbally distinct.
6. **Freshness is underused:** Customers need to know whether a catalogue or opening status is current. Use real update timestamps and seller-entered status, not inferred "open now" labels.
7. **Seller activation needs a guided path:** Registration should lead into a simple checklist and explain how to become ready for public discovery.
8. **Admin needs quality operations, not just controls:** Add review queues, reasons for rejection, duplicate detection support, report handling and a clear audit trail before adding more decorative analytics.
9. **Mobile customer discovery needs special attention:** Search, categories, locality filters, product cards and contact actions should remain easy to use with one hand.
10. **Avoid feature sprawl:** Do not add cart, checkout, delivery tracking, subscriptions, complex messaging or AI recommendations before discovery and trust work reliably.

## 5. Information architecture

### Customer experience
- Home
- Explore
  - Search sellers
  - Search products
  - Filter by category
  - Filter by city/locality
- Categories
- Curated collections / Featured
- Seller catalogue
  - Seller identity and approval explanation
  - Location and opening information
  - Product catalogue
  - Seller story
  - WhatsApp / Call / Enquiry / Share
  - Similar sellers where relevant
- Saved sellers

### Seller experience
- Overview
- My catalogue
- Enquiries
- Profile and business information
- Opening hours and special updates
- Share catalogue / QR
- Growth insights
- Notifications
- Application status (before approval)

### Admin experience
- Overview and pending queue
- Seller review
- Live sellers and status management
- Reports / review moderation
- Categories
- Featured collections
- Storage and platform limits
- Feature access
- Admin activity / audit history

Keep the current desktop fixed vertical sidebar and mobile slide-out vertical drawer. Do not replace it with a crowded horizontal tab strip.

## 6. Page-by-page design direction

### Home
1. Clear headline: "Find the people behind local businesses."
2. One search field with a simple choice between sellers and products.
3. Locality/category discovery based on actual launch coverage.
4. A small editorial collection, not a generic banner carousel.
5. New or recently updated catalogues.
6. A seller invitation that explains the free catalogue proposition clearly.
7. Trust explanation: what approval checks and what it does not guarantee.

### Explore
- Persistent search field.
- Seller / product switch with selected state.
- Category and locality filters.
- Result count and active filter chips.
- Cards show image, seller/product name, category, locality, and meaningful freshness/approval cues.
- Clear empty states that suggest changing a filter rather than making users start over.

### Seller catalogue
- Strong business identity and clear location.
- A short seller-written introduction.
- Accurate hours and temporary notices.
- Product-first visual grid with readable details.
- Contact buttons with accessible labels.
- Share and save actions.
- Similar sellers only when relevance is real.
- Do not let decorative elements push the catalogue far below the fold.

### Seller onboarding
- Explain the platform in one sentence before the form.
- Split only when it reduces cognitive load.
- Mark required and optional fields clearly.
- Validate phone, WhatsApp and URLs with human-readable errors.
- Explain the 1–24 hour review estimate.
- Show status and next steps after submission.
- Do not imply that browser notifications are guaranteed; keep in-app status authoritative.

### Seller dashboard
- First screen answers: Is my catalogue public? What needs attention? What did customers do?
- Use a compact overview with profile completion, new enquiries and catalogue readiness.
- Make "Add product", "Preview catalogue" and "Share catalogue" obvious.
- Keep analytics understandable and honest about measurement limits.
- Avoid empty chart decoration when there is no data.

### Admin console
- Put pending seller applications and unresolved reports first.
- Review screens should show submitted details, catalogue examples and missing information together.
- Rejection requires a reason the seller can understand.
- Featured placement should have an expiry/rotation rule and should not be confused with approval.
- Keep a history of important admin actions.
- Storage controls should explain current usage, limit and what happens when a limit is reached.

## 7. Visual design system

Preserve the existing burgundy and cream palette. Improve consistency rather than rebranding.

- **Primary:** Existing NammaSpot burgundy.
- **Background:** Warm cream / off-white.
- **Surface:** White or lightly tinted neutral cards.
- **Text:** Deep charcoal for body text; muted grey for supporting information.
- **Status:** Use restrained semantic colours for pending, approved, rejected and suspended.
- **Typography:** One clear display style for page headings and a highly readable body style.
- **Spacing:** Consistent 4/8-point rhythm; generous section spacing; compact data tables.
- **Cards:** Consistent image ratio, corner radius, padding and action placement.
- **Buttons:** One primary action per region; secondary actions visually quieter.
- **Forms:** Persistent labels, helpful examples, clear errors and visible focus states.
- **Accessibility:** Keyboard focus, sufficient contrast, descriptive image alt text, touch targets around 44px, reduced-motion support and no colour-only status communication.

Do not make the product look "premium" by adding gradients, glass effects, excessive animation or oversized empty hero sections. Local sellers need clarity and confidence more than visual effects.

## 8. Product rules that protect the positioning

- No cart or checkout in the current product scope.
- No delivery promises or logistics workflow.
- No seller subscriptions until adoption and value are demonstrated.
- No paid ranking mixed into organic search.
- Featured placement must be labelled and time-bounded.
- No false "open now", "verified", "popular" or "best seller" claims.
- Never expose seller private application data on public pages.
- Collect only the information needed to run discovery and enquiries.
- Make report, block and moderation actions understandable.
- Keep customer contact direct and seller-controlled.

## 9. Metrics that matter

### Customer discovery
- Search-to-result rate.
- Search-to-seller-catalogue click-through.
- Product-to-seller click-through.
- Save rate.
- Contact/enquiry click-through.
- Zero-result searches by category and locality.

### Seller activation
- Registration completion rate.
- Approval turnaround time.
- Approved-to-profile-complete rate.
- Percentage with at least three catalogue items.
- Share-link and QR usage.
- Catalogue freshness.

### Marketplace quality
- Percentage of active sellers with current contact details.
- Percentage with accurate location and hours.
- Report rate and resolution time.
- Duplicate / incomplete listing rate.
- Enquiry response rate, if measured reliably.

Do not optimise for raw registrations alone. A smaller number of complete, current catalogues is more valuable than many empty profiles.

## 10. Implementation roadmap

### Phase 0 — Foundation and consistency
- Correct "seller website" wording to "seller catalogue".
- Make location labels configurable and remove misleading hardcoded coverage claims.
- Standardise approval, featured and freshness labels.
- Check responsive layout, accessibility and empty/error states.

### Phase 1 — Discovery quality
- Improve home sections using approved seller inventory.
- Add robust locality/category filters and active filter chips.
- Improve search result cards and zero-result guidance.
- Add curated collections backed by real seller records.

### Phase 2 — Trust and seller activation
- Clarify what seller approval means.
- Improve seller profile completeness guidance.
- Add catalogue last-updated information where supported.
- Improve admin review reasons and report workflow.
- Add admin audit history for sensitive actions.

### Phase 3 — Seller growth
- Make QR/share assets easier to use.
- Explain analytics and traffic sources.
- Add useful seller guidance based on profile/catalogue gaps.
- Improve enquiry status and response clarity.

### Phase 4 — Local expansion
- Launch locality pages only where there is sufficient supply.
- Add Tamil-language UI support after translation and content review.
- Build festival/seasonal collections with admin approval.
- Expand city by city based on seller activation and customer demand.

## 11. Acceptance criteria before calling the redesign complete

- A first-time customer can understand NammaSpot in five seconds.
- A customer can find a seller or product without understanding platform jargon.
- A seller can register, understand the review process and check status.
- An approved seller can publish a useful catalogue without help.
- A customer can see location, hours, catalogue and contact options on mobile.
- Approval, featured placement and popularity are never conflated.
- Every important screen has loading, empty, error and success states.
- The desktop and mobile experiences both work without horizontal overflow.
- No existing seller data, admin access, catalogue records or working flows are broken.
- Build, lint and automated tests pass before production deployment.

## 12. Recommended first implementation slice

Start with **Phase 0**, then ship Phase 1 in small, testable changes. The immediate highest-value correction is to make the product language and geography match the real product: "catalogue", "local seller", "area" and "city" rather than "seller website" and hardcoded Chennai-only coverage.

This is safer and more valuable than adding a large new feature before the current discovery journey is consistent.
