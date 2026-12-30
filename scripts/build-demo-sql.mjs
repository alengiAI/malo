// Writes supabase/demo-listings.sql from the app's sample listings.
import { writeFileSync } from 'node:fs';

import { sampleListings } from '../src/data/sample-listings.ts';

const text = (value) => (value === null ? 'null' : `'${String(value).replaceAll("'", "''")}'`);
const number = (value) => (value === null ? 'null' : value);

const blocks = sampleListings.map(({ pricing: p, ...listing }) => {
  const photos = listing.photos.map((url, i) => `(listing, ${text(url)}, ${i})`).join(',\n    ');
  const amenities = listing.amenities.map((id) => `(listing, ${text(id)})`).join(', ');
  return `
  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, ${text(`${listing.title} (demo)`)}, ${text(listing.mode)}, ${text(listing.propertyType)},
    ${text(listing.area)}, ${text(listing.landmark)}, ${text(listing.description)},
    ${listing.bedrooms}, ${listing.bathrooms}, ${number(listing.maxGuests)}, ${text(listing.listedBy)},
    'approved', ${listing.verificationLevel}, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, ${[p.nightly, p.weekly, p.monthly, p.rent, p.deposit, p.advanceRent, p.viewingFee, p.agentFee, p.otherFees].map(number).join(', ')});
  insert into public.property_media (property_id, url, sort_order) values
    ${photos};
  insert into public.property_amenities values ${amenities};`;
});

writeFileSync(
  new URL('../supabase/demo-listings.sql', import.meta.url),
  `-- Made by \`npm run demo:sql\`. Invented listings for testing only: never run this on the live project.
-- They belong to the first admin, so sign in once and make yourself an admin first.
-- To remove them: delete from public.properties where title like '% (demo)';
do $$
declare
  owner uuid;
  listing uuid;
begin
  select id into owner from public.profiles where role = 'admin' order by created_at limit 1;
  if owner is null then
    raise exception 'Make yourself an admin first (step 5 in supabase/README.md)';
  end if;
${blocks.join('\n')}
end;
$$;
`,
);
