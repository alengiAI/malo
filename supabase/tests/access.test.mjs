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
