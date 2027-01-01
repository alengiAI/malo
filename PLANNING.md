# Malo — MVP 1 planning

## Product goal

Build a mobile-first local accommodation marketplace for Lilongwe that helps people:

1. Find affordable, verified short stays by night, week, or month.
2. Discover long-term rental homes with transparent move-in costs.
3. Request viewings for long-term properties.
4. Contact trusted hosts, landlords, or authorised representatives.
5. Swap homes with another resident who is moving the other way. This is the main feature.

The first release should test whether verified local supply and transparent pricing create repeat usage and successful bookings. It is not a full Airbnb clone or property-management system.

## Primary users

- **Guest:** books a short stay.
- **Long-term renter:** searches for a monthly rental and requests a viewing.
- **Swapping resident:** lists the home they live in and the areas they want, then agrees a swap with another resident.
- **Host/landlord:** lists short-stay or long-term accommodation and manages inquiries.
- **Admin:** verifies listings, moderates users, manages reports, and monitors bookings.

## MVP success criteria

The product is ready for a pilot when it can support:

- Phone-based account creation.
- Approved accommodation listings with photos, price, location, availability, and verification status.
- Search and filters for short stays and monthly rentals.
- Short-stay booking requests with date selection and total price calculation.
- Long-term viewing requests with transparent rent, deposit, advance rent, and fees.
- Host/landlord listing management.
- Admin approval, verification, expiry, and report handling.
- Basic event analytics for listings, inquiries, viewing requests, and bookings.

Pilot targets:

- 30 verified active listings.
- 50 serious renter or guest requests.
- 25 completed viewings or stays.
- 5 successful move-ins or completed short-stay bookings.
- At least 5 hosts or landlords willing to list again.

## Product structure

Use one marketplace with two clearly separated modes:

- **Stay:** nightly, weekly, or monthly short accommodation.
- **Rent:** long-term monthly rental discovery and viewing requests.

Do not combine the transactions. A short stay has dates, checkout, booking status, and possibly payment. A long-term rental has monthly rent, deposit, advance rent, viewing, and landlord approval.

## MVP user journeys

### Guest booking

1. Open Stay mode.
2. Search by area, dates, guests, and price.
3. Open a listing.
4. Review photos, amenities, rules, verification, and total price.
5. Request booking.
6. Host or admin confirms availability.
7. Guest receives booking reference and contact/check-in details.
8. Guest completes stay and submits feedback.

### Long-term rental search

1. Open Rent mode.
2. Search by area, budget, bedrooms, and move-in date.
3. Review total estimated move-in cost.
4. Contact landlord or representative.
5. Request a viewing.
6. Host confirms or reschedules.
7. Admin records viewing result and any report.

### Host/landlord listing

1. Register with phone number.
2. Choose short stay, long-term rental, or both.
3. Enter property details, prices, fees, and availability.
4. Upload photos.
5. Submit listing.
6. Admin verifies and approves, requests changes, or rejects.
7. Host manages availability, inquiries, bookings, and listing status.

### Admin verification

1. Review submitted listing.
2. Contact owner or representative.
3. Check property details, availability, price, photos, and authority to list.
4. Set verification level and internal notes.
5. Approve, request correction, reject, or flag for review.
6. Reconfirm active listings before expiry.

## Core feature scope

### Guest/renter

- Phone number and password login. SMS codes only for new accounts and forgotten passwords.
- Profile with name, phone, and preferred contact method.
- Stay/Rent mode switch.
- Search and filters.
- Listing results and details.
- Transparent cost breakdown.
- Save listing.
- Share listing through WhatsApp.
- Contact host/landlord.
- Request short-stay booking.
- Request long-term viewing.
- View inquiries, bookings, and viewing statuses.
- Report listing or user.
- Submit post-stay or post-viewing feedback.

### Host/landlord

- Phone registration and basic profile.
- Add, edit, pause, renew, and mark listing unavailable.
- Upload photos and optional short video.
- Set nightly, weekly, and monthly prices.
- Set long-term rent, deposit, advance rent, and other fees.
- Manage availability calendar for short stays.
- Accept, reject, or reschedule booking/viewing requests.
- Contact guest/renter.
- View basic booking and inquiry history.

### Admin

- Admin authentication.
- User search and suspension.
- Listing review queue.
- Verification checklist and verification level.
- Listing approval, rejection, expiry, and removal.
- Report and complaint management.
- Booking/viewing oversight.
- Manual payment-status recording only.
- Basic dashboard and exportable records.

## Trust model

Every listing must show:

- Last verified date.
- Verification status.
- Owner-direct or authorised representative label.
- Rent or nightly price.
- Deposit and advance rent where applicable.
- Viewing fee and agent fee where applicable.
- Estimated total move-in cost for long-term rentals.
- Availability date or calendar.

Verification levels:

1. **Phone verified:** contact number confirmed.
2. **Details checked:** price, location, and availability confirmed.
3. **Property visited:** platform representative visited the property.
4. **Authority confirmed:** owner or authorised representative evidence reviewed.

Do not claim that a property is fully safe, legally approved, or risk-free. Show exactly what was checked.

## Initial data model

Use a relational model or equivalent structured store with these entities:

- `User`: id, role, name, phone, phoneVerified, status, createdAt.
- `HostProfile`: userId, hostType, verificationStatus, responseRate.
- `Property`: id, ownerId, title, mode, propertyType, area, landmark, description, status, verificationLevel, lastVerifiedAt.
- `PropertyMedia`: id, propertyId, url, type, sortOrder.
- `Amenity`: id, name.
- `PropertyAmenity`: propertyId, amenityId.
- `Pricing`: propertyId, nightlyPrice, weeklyPrice, monthlyPrice, deposit, advanceRent, viewingFee, agentFee, otherFees.
- `Availability`: propertyId, startDate, endDate, status.
- `Inquiry`: id, propertyId, requesterId, message, status, createdAt.
- `BookingRequest`: id, propertyId, guestId, checkIn, checkOut, guests, quotedTotal, status.
- `ViewingRequest`: id, propertyId, renterId, preferredDate, preferredTime, status.
- `Report`: id, reporterId, targetType, targetId, category, description, status.
- `Review`: id, authorId, propertyId, bookingId or viewingId, rating fields, comment, status.
- `VerificationLog`: id, propertyId, adminId, checks, notes, result, createdAt.
- `Event`: userId, eventName, entityType, entityId, metadata, createdAt.

- `SwapHome`: id, ownerId, area, type, rooms, tenure, monthlyRent, photos, wantedAreas, minBedrooms, status, verificationLevel.
- `SwapProposal`: id, fromHome, toHome, message, status, fromConfirmed, toConfirmed.

House swaps are separate from bookings, because no rent or booking changes hands. An admin approves each home. The app puts direct matches first, where each side wants the other's area and size. Phone numbers open after a proposal is accepted, and a swap is final when both sides confirm. Tenants are told that their landlord has to agree.

## Technical direction

- Mobile-first responsive web app or Android-first app, depending on the selected build environment.
- Use a managed authentication service with phone number and password, and SMS codes to confirm a number.
- Use managed database and object storage for listing media.
- Use server-side authorization for renter, host, and admin roles.
- Store image URLs and thumbnails; compress uploads.
- Use WhatsApp/deep links and phone links for early communication rather than building full chat.
- Use a simple availability model before implementing complex calendar synchronization.
- Use manual payment status records in MVP 1; do not hold deposits, rent, or escrow funds.
- Keep admin verification tools in the same application behind role-based access.

## Non-goals for MVP 1

- Swap chains between three or more homes.
- Rent or deposit escrow.
- Automated host payouts.
- Full in-app chat.
- AI recommendations or dynamic pricing.
- Property sales and land listings.
- Maintenance and cleaning marketplace.
- Public star-rating system with no moderation.
- Multi-city rollout.
- iOS app.
- Legal claim that all listings are safe or officially approved.

## Product decisions

- Start in Lilongwe only.
- Use English initially; design text so Chichewa can be added later.
- Keep Stay and Rent as separate modes.
- Make total costs more prominent than monthly or nightly headline prices.
- Require admin approval before listings become public.
- Expire listings unless the host reconfirms them.
- Prefer simple workflows and manual operations over premature automation.
- Optimize for low bandwidth and mobile screens.

## Key risks

- Fake, stale, or duplicated listings.
- Hosts refusing to keep availability current.
- Guests paying outside the platform without protection.
- Regulatory obligations if the platform acts as an estate agent or handles client money.
- Safety incidents during viewings or stays.
- Insufficient short-stay supply at genuinely affordable prices.
- Mixing short-stay and long-term rental expectations in one workflow.

## Definition of done for the first pilot

A pilot is ready when a new guest can find an approved listing, request a stay, receive a confirmed response, and submit feedback; a renter can find a monthly property and request a viewing; a host can submit and manage a listing; and an admin can verify, expire, and remove listings without editing the database directly.
