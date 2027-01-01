// Runs the real migration in an in-memory Postgres and checks who can do what.
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { before, test } from 'node:test';

const HOST = '00000000-0000-0000-0000-000000000001';
const GUEST = '00000000-0000-0000-0000-000000000002';
const ADMIN = '00000000-0000-0000-0000-000000000003';
const OTHER = '00000000-0000-0000-0000-000000000004';
const dir = new URL('../', import.meta.url);
let db;
let listing;

/** Runs one statement as an app user (or a signed-out visitor when id is null). */
async function as(id, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('test.uid', $1, true)`, [id ?? '']);
    await tx.exec(`set local role ${id ? 'authenticated' : 'anon'}`);
    return tx.query(sql, params);
  });
}
const rejects = (promise, pattern) => assert.rejects(promise, pattern);
const day = (offset) => `((now() at time zone 'Africa/Blantyre')::date + ${offset})`;
const approve = () =>
  db.query(
    `update properties set status = 'approved', expires_at = now() + interval '30 days' where id = $1`,
    [listing],
  );

before(async () => {
  db = new PGlite();
  // The parts of Supabase that the migration relies on.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    grant usage on schema public, auth, storage to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    create table auth.users (id uuid primary key, phone text, phone_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id serial, bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant all on storage.objects to anon, authenticated;
    grant usage on all sequences in schema storage to authenticated;
  `);
  for (const file of readdirSync(new URL('migrations/', dir)).sort()) {
    await db.exec(readFileSync(new URL(`migrations/${file}`, dir), 'utf8'));
  }
  for (const [i, id] of [HOST, GUEST, ADMIN, OTHER].entries()) {
    await db.query(`insert into auth.users values ($1, $2, now())`, [id, `26599100000${i}`]);
  }
  await db.query(`update profiles set role = 'admin' where id = $1`, [ADMIN]);
  await as(HOST, `select become_host('owner')`);
  const { rows } = await as(
    HOST,
    `insert into properties (title, mode, property_type, area, bedrooms, bathrooms, max_guests, status)
     values ('Two bedroom flat', 'both', 'apartment', 'area-47', 2, 1, 4, 'pending') returning id`,
  );
  listing = rows[0].id;
  await as(
    HOST,
    `insert into pricing (property_id, nightly_price, weekly_price, monthly_price, monthly_rent,
       deposit, advance_rent, other_fees)
     values ($1, 40000, 250000, 900000, 600000, 600000, 1800000, 5000)`,
    [listing],
  );
});

test('every table in public has row level security on', async () => {
  const { rows } = await db.query(
    `select relname from pg_class where relnamespace = 'public'::regnamespace
     and relkind = 'r' and not relrowsecurity`,
  );
  assert.deepEqual(rows, []);
});

test('unapproved listings are hidden from everyone but their owner and admins', async () => {
  const count = async (id) => (await as(id, `select 1 from properties`)).rows.length;
  assert.deepEqual(
    [await count(null), await count(GUEST), await count(HOST), await count(ADMIN)],
    [0, 0, 1, 1],
  );
  assert.equal((await as(null, `select 1 from pricing`)).rows.length, 0);
});

test('a host cannot approve or verify their own listing', async () => {
  await rejects(as(HOST, `update properties set status = 'approved'`), /cannot go from/);
  await rejects(as(HOST, `update properties set verification_level = 4`), /Only an admin/);
  await rejects(
    as(HOST, `update properties set expires_at = now() + interval '9 years'`),
    /Only an admin/,
  );
});

test('an admin can approve, and then the public can see it', async () => {
  await as(
    ADMIN,
    `update properties set status = 'approved', verification_level = 3,
    last_verified_at = now(), expires_at = now() + interval '30 days'`,
  );
  assert.equal((await as(null, `select 1 from properties`)).rows.length, 1);
  assert.equal((await as(null, `select 1 from pricing`)).rows.length, 1);
});

test('nobody can edit another person’s listing', async () => {
  const { rows } = await as(GUEST, `update properties set title = 'Hijacked' returning id`);
  assert.equal(rows.length, 0);
  await rejects(
    as(GUEST, `insert into property_media (property_id, url, sort_order) values ($1, 'x', 0)`, [
      listing,
    ]),
    /row-level security/,
  );
});

test('people cannot give themselves a role or change their phone or status', async () => {
  for (const change of [`role = 'admin'`, `phone = '1'`, `status = 'active'`]) {
    await rejects(as(GUEST, `update profiles set ${change}`), /permission denied/);
  }
  const { rows } = await as(GUEST, `update profiles set name = 'Guest' returning id`);
  assert.deepEqual(rows, [{ id: GUEST }]);
});

test('profiles and phone numbers are private', async () => {
  assert.equal((await as(GUEST, `select 1 from profiles`)).rows.length, 1);
  await rejects(as(null, `select 1 from profiles`), /permission denied/);
  await rejects(as(null, `select * from listing_contact($1)`, [listing]), /permission denied/);
  const { rows } = await as(GUEST, `select phone from listing_contact($1)`, [listing]);
  assert.equal(rows[0].phone, '265991000000');
});

test('a booking total is worked out on the server', async () => {
  const total = async (nights) =>
    (
      await as(
        GUEST,
        `select quoted_total from request_booking($1, ${day(1)}, ${day(1 + nights)}, 2)`,
        [listing],
      )
    ).rows[0].quoted_total;
  assert.equal(await total(2), 85000);
  assert.equal(await total(9), 335000);
  assert.equal(await total(31), 945000);
  await rejects(
    as(
      GUEST,
      `insert into booking_requests (property_id, guest_id, check_in, check_out, guests, quoted_total)
      values ($1, '${GUEST}', ${day(1)}, ${day(2)}, 1, 1)`,
      [listing],
    ),
    /permission denied/,
  );
});

test('bad bookings are refused', async () => {
  const book = (id, from, to, guests) =>
    as(id, `select request_booking($1, ${day(from)}, ${day(to)}, ${guests})`, [listing]);
  await rejects(book(GUEST, -2, 2, 1), /valid dates/);
  await rejects(book(GUEST, 3, 3, 1), /valid dates/);
  await rejects(book(GUEST, 1, 2, 9), /Too many guests/);
  await rejects(book(HOST, 1, 2, 1), /own listing/);
  await rejects(book(null, 1, 2, 1), /permission denied/);
  await as(
    HOST,
    `insert into availability (property_id, start_date, end_date)
    values ($1, ${day(100)}, ${day(105)})`,
    [listing],
  );
  await rejects(book(GUEST, 104, 106, 1), /already taken/);
  await book(GUEST, 105, 106, 1);
});

test('requests are visible only to the two sides, and only the requester can cancel', async () => {
  const { rows } = await as(GUEST, `select id from request_viewing($1, ${day(3)}, 'morning')`, [
    listing,
  ]);
  const count = async (id) => (await as(id, `select 1 from viewing_requests`)).rows.length;
  assert.deepEqual([await count(GUEST), await count(HOST), await count(OTHER)], [1, 1, 0]);
  await rejects(as(OTHER, `select cancel_request($1)`, [rows[0].id]), /cannot be cancelled/);
  await as(GUEST, `select cancel_request($1)`, [rows[0].id]);
  await rejects(as(GUEST, `select cancel_request($1)`, [rows[0].id]), /cannot be cancelled/);
});

test('saved listings are private', async () => {
  await as(GUEST, `insert into saved_listings (property_id) values ($1)`, [listing]);
  assert.equal((await as(GUEST, `select 1 from saved_listings`)).rows.length, 1);
  assert.equal((await as(OTHER, `select 1 from saved_listings`)).rows.length, 0);
});

test('photos can only be uploaded to your own listing', async () => {
  const upload = (id) =>
    as(id, `insert into storage.objects (bucket_id, name) values ('listing-media', $1)`, [
      `${listing}/a.jpg`,
    ]);
  await upload(HOST);
  await rejects(upload(GUEST), /row-level security/);
});

test('changing the price or details sends an approved listing back for review', async () => {
  const status = async () =>
    (await db.query(`select status from properties where id = $1`, [listing])).rows[0].status;
  await as(HOST, `update pricing set nightly_price = 45000`);
  assert.equal(await status(), 'pending');
  await approve();
  await as(HOST, `update properties set status = 'paused'`);
  await as(HOST, `update properties set status = 'approved'`);
  assert.equal(await status(), 'approved');
  await as(HOST, `update properties set title = 'A different title'`);
  assert.equal(await status(), 'pending');
  await approve();
});

test('expired listings and suspended owners disappear from the public', async () => {
  const visible = async () => (await as(null, `select 1 from properties`)).rows.length;
  await db.exec(`update properties set expires_at = now() - interval '1 day'`);
  assert.equal(await visible(), 0);
  await approve();
  assert.equal(await visible(), 1);
  await db.query(`update profiles set status = 'suspended' where id = $1`, [HOST]);
  assert.equal(await visible(), 0);
  await rejects(
    as(HOST, `insert into pricing (property_id, nightly_price) values ($1, 1)`, [listing]),
    /row-level security/,
  );
});

test('the demo listings load and are public', async () => {
  await db.exec(readFileSync(new URL('demo-listings.sql', dir), 'utf8'));
  const { rows } = await as(null, `select 1 from properties where title like '% (demo)'`);
  assert.equal(rows.length, 8);
});

// ---------------------------------------------------------------- house swaps
const addHome = (id, area, wanted) =>
  as(
    id,
    `insert into swap_homes (area, property_type, bedrooms, bathrooms, tenure, wanted_areas)
     values ($1, 'house', 3, 2, 'owner', $2) returning id, status, verification_level`,
    [area, wanted],
  ).then(({ rows }) => rows[0]);
const swapStatus = async (table, id) =>
  (await db.query(`select status from ${table} where id = $1`, [id])).rows[0].status;
const homes = {};

test('a swap home is hidden until an admin approves it', async () => {
  homes.guest = await addHome(GUEST, 'area-18', ['area-12']);
  homes.other = await addHome(OTHER, 'area-12', ['area-18', 'area-10']);
  homes.admin = await addHome(ADMIN, 'area-10', ['area-12']);
  assert.equal(homes.guest.status, 'pending');
  const seen = async (id) => (await as(id, `select 1 from swap_homes`)).rows.length;
  assert.deepEqual([await seen(null), await seen(GUEST), await seen(ADMIN)], [0, 1, 3]);
  await rejects(as(GUEST, `update swap_homes set status = 'approved'`), /cannot go from/);
  await rejects(as(GUEST, `update swap_homes set verification_level = 4`), /Only an admin/);
  await rejects(as(GUEST, `select propose_swap($1)`, [homes.other.id]), /listed and checked/);
  await as(ADMIN, `update swap_homes set status = 'approved'`);
  assert.equal(await seen(null), 3);
});

test('everyone can read the cities and all 58 areas, and nobody can change them', async () => {
  const { rows } = await as(
    null,
    `select areas.*, cities.name as city_name from areas join cities on cities.id = areas.city
     order by number`,
  );
  assert.deepEqual(
    rows.map((row) => row.number),
    Array.from({ length: 58 }, (_, i) => i + 1),
  );
  for (const row of rows) {
    assert.equal(row.city_name, 'Lilongwe');
    assert.equal(row.name, row.number === 19 ? 'City Centre' : `Area ${row.number}`);
    // Nobody has told us yet what people call Area 23.
    assert.equal(Boolean(row.known_as && row.description), row.number !== 23);
    if (row.latitude === null) continue;
    assert.ok(row.latitude > -14.1 && row.latitude < -13.7, row.name);
    assert.ok(row.longitude > 33.7 && row.longitude < 33.9, row.name);
  }
  assert.equal(rows[6].known_as, 'Kawale');
  for (const table of ['areas', 'cities']) {
    await rejects(as(GUEST, `update ${table} set name = 'X'`), /permission denied/);
    await rejects(as(null, `delete from ${table}`), /permission denied/);
  }
});

test('swap homes need real areas, own photos and a different area to move to', async () => {
  const edit = (sql) => as(GUEST, `update swap_homes set ${sql} where id = '${homes.guest.id}'`);
  await rejects(edit(`wanted_areas = '{area-99}'`), /from the list/);
  await rejects(edit(`wanted_areas = '{area-18}'`), /check constraint/);
  await rejects(edit(`photos = '{${OTHER}/a.jpg}'`), /own photos/);
  await rejects(edit(`owner_id = '${OTHER}'`), /permission denied/);
  await rejects(addHome(GUEST, 'area-3', ['area-9']), /unique/);
  await edit(`wanted_areas = '{area-12,area-10}'`);
  assert.equal(await swapStatus('swap_homes', homes.guest.id), 'approved');
  await edit(`bedrooms = 4`);
  assert.equal(await swapStatus('swap_homes', homes.guest.id), 'pending');
  await db.exec(`update swap_homes set status = 'approved'`);
  const { rows } = await as(
    OTHER,
    `update swap_homes set bedrooms = 9 where id = $1 returning id`,
    [homes.guest.id],
  );
  assert.equal(rows.length, 0);
});

test('phone numbers open only after a swap is accepted', async () => {
  await as(GUEST, `select propose_swap($1, 'Shall we?')`, [homes.other.id]);
  await rejects(as(OTHER, `select propose_swap($1)`, [homes.guest.id]), /already have an open/);
  await rejects(as(GUEST, `select propose_swap($1)`, [homes.guest.id]), /your own home/);
  homes.deal = (await as(GUEST, `select id from swap_proposals`)).rows[0].id;
  const phone = async (id) =>
    (await as(id, `select phone from swap_contact($1)`, [homes.deal])).rows[0]?.phone;
  assert.equal(await phone(OTHER), undefined);
  await rejects(as(GUEST, `select answer_swap($1, true)`, [homes.deal]), /cannot be answered/);
  await rejects(as(HOST, `select answer_swap($1, true)`, [homes.deal]), /cannot be answered/);
  await as(OTHER, `select answer_swap($1, true)`, [homes.deal]);
  assert.deepEqual([await phone(GUEST), await phone(OTHER)], ['265991000003', '265991000001']);
  assert.equal(await phone(ADMIN), undefined);
  assert.equal((await as(HOST, `select 1 from swap_proposals`)).rows.length, 0);
  await rejects(as(GUEST, `update swap_proposals set status = 'completed'`), /permission denied/);
});

test('a swap is final only when both sides confirm, and then both homes close', async () => {
  await as(ADMIN, `select propose_swap($1)`, [homes.other.id]);
  await as(GUEST, `select confirm_swap($1)`, [homes.deal]);
  await as(GUEST, `select confirm_swap($1)`, [homes.deal]);
  assert.equal(await swapStatus('swap_proposals', homes.deal), 'accepted');
  await as(OTHER, `select confirm_swap($1)`, [homes.deal]);
  assert.equal(await swapStatus('swap_proposals', homes.deal), 'completed');
  assert.equal(await swapStatus('swap_homes', homes.guest.id), 'swapped');
  assert.equal(await swapStatus('swap_homes', homes.other.id), 'swapped');
  const { rows } = await db.query(`select status from swap_proposals where id <> $1`, [homes.deal]);
  assert.deepEqual(rows, [{ status: 'cancelled' }]);
  await rejects(as(ADMIN, `select propose_swap($1)`, [homes.other.id]), /no longer open/);
  // Each side can still see the other's home.
  const { rows: seen } = await as(GUEST, `select 1 from swap_homes where id = $1`, [
    homes.other.id,
  ]);
  assert.equal(seen.length, 1);
});

test('swap photos can only go in your own folder', async () => {
  const upload = (id, folder) =>
    as(id, `insert into storage.objects (bucket_id, name) values ('swap-media', $1)`, [
      `${folder}/a.jpg`,
    ]);
  await upload(GUEST, GUEST);
  await rejects(upload(GUEST, OTHER), /row-level security/);
});

// ---------------------------------------------------------------- admin checks
const review = (id, home, { approve, level = 2, note = '', seen }) =>
  as(
    id,
    `select review_swap_home($1, $2, $3, $4,
       coalesce($5::timestamptz, (select updated_at from swap_homes where id = $1)))`,
    [home, approve, level, note, seen ?? null],
  );

test('only an admin approves a home, and only the version they looked at', async () => {
  await db.query(`update profiles set status = 'active' where id = $1`, [HOST]);
  homes.host = (await addHome(HOST, 'area-3', ['area-9'])).id;
  await rejects(review(HOST, homes.host, { approve: true }), /Only an admin/);
  await rejects(as(null, `select close_report($1)`, [homes.host]), /permission denied/);
  await rejects(
    review(ADMIN, homes.host, { approve: true, seen: '2020-01-01' }),
    /changed since you opened it/,
  );
  await rejects(review(ADMIN, homes.host, { approve: true, level: 0 }), /what was checked/);
  await review(ADMIN, homes.host, { approve: true, level: 3 });
  const { rows } = await as(null, `select verification_level from swap_homes where id = $1`, [
    homes.host,
  ]);
  assert.deepEqual(rows, [{ verification_level: 3 }]);
  await rejects(review(ADMIN, homes.host, { approve: true }), /Only a waiting home/);
});

test('a home is turned down with a reason that only its resident can read', async () => {
  await rejects(review(ADMIN, homes.host, { approve: false }), /a reason/);
  await review(ADMIN, homes.host, { approve: false, note: 'The photos are too dark' });
  assert.equal(await swapStatus('swap_homes', homes.host), 'rejected');
  const notes = async (id) =>
    (await as(id, `select note from swap_home_reviews where not approved`)).rows;
  assert.deepEqual(await notes(HOST), [{ note: 'The photos are too dark' }]);
  assert.deepEqual(await notes(GUEST), []);
  await rejects(as(null, `select note from swap_home_reviews`), /permission denied/);
  await rejects(as(HOST, `select admin_id from swap_home_reviews`), /permission denied/);
  await rejects(as(HOST, `update swap_home_reviews set note = ''`), /permission denied/);
  await rejects(as(HOST, `update swap_homes set status = 'approved'`), /cannot go from/);
  await as(HOST, `update swap_homes set bedrooms = 2`);
  assert.equal(await swapStatus('swap_homes', homes.host), 'pending');
});

test('only an admin closes a report, once', async () => {
  await as(
    GUEST,
    `insert into reports (target_type, target_id, category) values ('swap_home', $1, 'scam')`,
    [homes.host],
  );
  const { rows } = await as(ADMIN, `select id from reports where target_id = $1`, [homes.host]);
  await rejects(as(GUEST, `select close_report($1)`, [rows[0].id]), /Only an admin/);
  await as(ADMIN, `select close_report($1)`, [rows[0].id]);
  await rejects(as(ADMIN, `select close_report($1)`, [rows[0].id]), /already closed/);
});
