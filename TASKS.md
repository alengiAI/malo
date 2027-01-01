# Malo — MVP 1 task list

Use this list to keep the coding agent inside the agreed scope. Complete tasks in order unless a dependency requires otherwise.

## Phase 0 — project foundation

- [ ] Initialize the application in the selected stack.
- [ ] Add environment configuration for database, storage, authentication, and app URL.
- [ ] Add formatting, linting, type checking, and test commands.
- [ ] Create a shared design token file for colors, typography, spacing, radii, and status colors.
- [ ] Add mobile-first layout and responsive navigation.
- [ ] Add a README that points to `PLANNING.md` and this task list.

## Phase 1 — authentication and roles

- [x] Implement phone number and password login, with an SMS code only for new accounts and forgotten passwords.
- [x] Show only the login page to anyone who is not signed in, and return there on signing out.
- [ ] Create User records with renter, host, and admin roles.
- [ ] Add protected routes for authenticated users.
- [ ] Add role-based access checks on the server/API, not only in the UI.
- [ ] Add profile page with name, phone, and preferred contact method.
- [ ] Add logout and account deletion request flow.
- [ ] Seed one development admin account without exposing production credentials.

## Phase 2 — database and storage

- [ ] Implement the entities defined in `PLANNING.md`.
- [ ] Add database migrations or schema management.
- [x] Add seed data for Lilongwe areas, property types, and amenities.
- [ ] Add object storage for listing photos.
- [ ] Validate uploaded file type, size, and image count.
- [ ] Generate or store compressed image variants.
- [ ] Add createdAt, updatedAt, and status fields consistently.

## Phase 3 — public discovery

- [ ] Build the home screen with Stay and Rent mode selection.
- [x] Build listing search with city, area, price, bedrooms, property type, and verification filters.
- [ ] Before adding a second city: search listings by city too, and read the city name on Explore from the database.
- [ ] Build listing result cards with price, area, photos, verification, and last-verified date.
- [ ] Build listing details with full cost breakdown and amenities.
- [ ] Show nightly/weekly/monthly prices for Stay listings.
- [ ] Show monthly rent, deposit, advance rent, viewing fee, agent fee, and estimated move-in total for Rent listings.
- [ ] Add listing share links for WhatsApp and other device share targets.
- [ ] Add saved listings for authenticated renters.
- [ ] Add empty, loading, error, and no-results states.
- [ ] Add listing reference numbers.

## Phase 4 — host and landlord listing workflow

- [ ] Build host onboarding and host profile.
- [ ] Build create-listing form with mode selection: Stay, Rent, or both.
- [ ] Build property details form.
- [ ] Build pricing and fee form.
- [ ] Build amenities form.
- [ ] Build photo upload and reorder flow.
- [ ] Build listing preview before submission.
- [ ] Build host listing dashboard.
- [ ] Add edit, pause, renew, and mark-unavailable actions.
- [ ] Add availability calendar for Stay listings.
- [ ] Add host response-time and booking-request status fields.
- [ ] Prevent unapproved listings from appearing in public search.

## Phase 5 — inquiries, viewing requests, and bookings

- [ ] Add call and WhatsApp contact links.
- [ ] Add inquiry form with a standard message template.
- [ ] Add long-term viewing request flow with date and time preferences.
- [ ] Add host accept, reject, and reschedule actions for viewings.
- [ ] Add Stay booking request flow with dates, guests, and quoted total.
- [ ] Add host accept, reject, and reschedule actions for bookings.
- [ ] Add status history for inquiries, viewings, and bookings.
- [ ] Add renter/guest dashboard for active and past requests.
- [ ] Send email, SMS, WhatsApp, or in-app notifications through an adapter that can be changed later.
- [ ] Add booking/viewing reference numbers.
- [ ] Do not implement escrow, deposit holding, or automated payouts in MVP 1.

## Phase 5b — house swaps (main feature)

- [x] List the home a resident lives in, with photos, tenure, and the areas they want.
- [x] Show direct matches first, then homes in the wanted areas.
- [x] Propose, accept, decline, take back, and confirm a swap from both sides.
- [x] Keep phone numbers private until a proposal is accepted.
- [x] Add the database tables, functions, access rules, and tests.
- [ ] Run the migration on the real Supabase project and test with two accounts.
- [x] Add the admin review queue for swap homes.
- [ ] Send a push notification for each proposal and answer.

## Phase 6 — verification, reports, and administration

- [x] Build admin authentication and admin layout.
- [ ] Build pending-listings review queue.
- [ ] Build verification checklist and verification logs.
- [ ] Add verification levels: phone verified, details checked, property visited, authority confirmed.
- [ ] Add approve, reject, request-correction, expire, hide, and remove listing actions.
- [ ] Add listing expiry and host reconfirmation workflow.
- [ ] Build user search, suspension, and blocking actions.
- [ ] Build report-listing and report-user flow.
- [ ] Build admin report queue with status, notes, and resolution.
- [ ] Add manual payment-status record only for platform service payments.
- [ ] Add CSV export for listings, bookings, viewings, and reports.

## Phase 7 — feedback and measurement

- [ ] Add post-stay feedback form.
- [ ] Add post-viewing feedback form.
- [ ] Moderate feedback before public display.
- [ ] Track events: search, listing view, save, share, contact, inquiry, viewing request, booking request, approval, completion, and report.
- [ ] Build admin metrics for verified listings, active requests, completed viewings, completed stays, and successful matches.
- [ ] Add event properties for mode, area, price band, and listing ID.
- [ ] Verify that metrics can be traced back to real users and listings.

## Phase 8 — safety and launch readiness

- [ ] Add safety guidance before contact, viewing, and booking.
- [ ] Add suspicious-payment warning.
- [ ] Add report and emergency-contact information.
- [ ] Add privacy policy, terms, cancellation policy, and listing disclaimer placeholders for legal review.
- [ ] Confirm that the app does not claim every listing is safe or legally approved.
- [ ] Test account permissions for renter, host, and admin roles.
- [ ] Test fake, stale, duplicate, rejected, and expired listings.
- [ ] Test low-bandwidth image loading and mobile layouts.
- [ ] Test booking and viewing status transitions.
- [ ] Test notification failures and retry behavior.
- [ ] Seed 10–20 realistic Lilongwe listings for internal testing.
- [ ] Run a closed pilot with invited renters and hosts.

## Deferred backlog

- [ ] Swap chains between three or more homes.
- [ ] In-app chat.
- [ ] Mobile-money payment integration.
- [ ] Escrow and host payouts.
- [ ] Public reviews and ratings.
- [ ] Smart recommendations.
- [ ] Dynamic pricing.
- [ ] Cleaning and maintenance services.
- [ ] Property sales and land listings.
- [ ] Additional Malawi cities.
- [ ] Native iOS application.

## Release gate

Do not call MVP 1 complete until the following are true:

- [ ] A guest can discover and request a short stay from a mobile device.
- [ ] A renter can discover a monthly property and request a viewing.
- [ ] A host can submit and manage a listing.
- [ ] An admin can verify, approve, expire, and remove listings.
- [ ] The app displays transparent prices and fees.
- [ ] Reports and basic safety guidance work.
- [ ] Role-based authorization is tested server-side.
- [ ] Core events are recorded for the pilot.
- [ ] No client deposits or rent are held by the platform.
- [ ] Pilot operators can perform verification and support without direct database edits.
