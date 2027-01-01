# Connecting Malo to Supabase

Do these steps once. The free plan is enough for building and testing.

1. **Create the project.** Go to [supabase.com/dashboard](https://supabase.com/dashboard), choose **New project**, name it `malo` and pick a region in Europe. Let Supabase generate the database password and keep it in a password manager. Nobody needs to send it to anyone.

2. **Create the tables.** Open **SQL Editor**, paste everything from [`migrations/20261231131027_initial_schema.sql`](migrations/20261231131027_initial_schema.sql) and choose **Run**. Then do the same with [`migrations/20261231131108_house_swaps.sql`](migrations/20261231131108_house_swaps.sql), then [`migrations/20270101050652_admin_review.sql`](migrations/20270101050652_admin_review.sql), then [`migrations/20270101071853_all_areas.sql`](migrations/20270101071853_all_areas.sql), and then [`migrations/20270101090000_places.sql`](migrations/20270101090000_places.sql), in that order. They also create the photo storage and the access rules.

3. **Turn on phone login.** Go to **Authentication > Sign In / Providers > Phone** and enable it. Supabase asks for an SMS provider even for testing, so choose any and type `placeholder` in its fields: nothing is sent to test numbers. Under **Test Phone Numbers and OTPs**, add your number with a code you choose, in this form: `265991234567=123456`. Set a date for **Test OTPs Valid Until** and save. Remove the test numbers before launch.

4. **Connect the app.** In the project's **Connect** window or its API key settings, copy the **Project URL** and the **publishable** key into `.env`:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<your project>.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   Never put a secret key in `.env`. Restart the app with `npm start`. The "Sample listings" notice disappears once it is connected.

5. **Make yourself an admin.** Create an account in the app with your test number, then run this in **SQL Editor** with your own number:

   ```sql
   update public.profiles set role = 'admin' where phone = '265991234567';
   ```

6. **Optional: add demo listings.** Run [`demo-listings.sql`](demo-listings.sql) in **SQL Editor** to have something to look at. Do not use it on the live project.

7. **Approve swap homes.** A home listed for swapping stays hidden until it is approved. As an admin, open **Profile > Check homes and reports** in the app, call the resident, choose what you checked and approve the home, or turn it down with a reason.

## Sending real codes with Mithenga

The function [`functions/send-sms`](functions/send-sms/index.ts) sends login codes through [Mithenga](https://mithenga.com/developers?tab=sms). Supabase calls it each time someone asks for a code. Each code is one SMS.

1. **Deploy the function** with the name `send-sms` and with JWT verification off. It checks Supabase's signature itself.
2. **Make an API key** in Mithenga under Settings > API keys.
3. **Create the hook.** In Supabase, open **Authentication > Hooks**, add a **Send SMS** hook of type HTTPS with the address `https://<your project>.supabase.co/functions/v1/send-sms`, and generate a secret.
4. **Save the secrets.** Open **Edge Functions > Secrets** and add:

   | Name                   | Value                                                 |
   | ---------------------- | ----------------------------------------------------- |
   | `MITHENGA_API_KEY`     | the key from step 2                                   |
   | `SEND_SMS_HOOK_SECRET` | the secret from step 3, starting with `v1,whsec_`     |
   | `MITHENGA_SENDER_ID`   | your approved sender ID; leave this out while testing |

   Keep these out of `.env`, the repository and chat messages.

Without its own sender ID the app uses the shared "Mithenga" sender, which reaches only the five test numbers you verify in their account. To reach everyone, request a sender ID there with the business certificate.

## Who can do what

Access is enforced in the database, so changing the app cannot get around it. `npm run test:db` checks these rules against the real migrations:

- The public sees only approved listings that have not expired and whose owner is active.
- Hosts edit only their own listings, and cannot approve or verify them. Changing the price, photos or details sends a listing back for review.
- Phone numbers are private. A signed-in person can ask for the contact of a public listing.
- Swap homes are hidden until approved. Phone numbers open to the two sides only after a proposal is accepted, and a swap is final when both confirm.
- Booking totals are worked out in the database, not taken from the app.
- Nobody can change their own role or account status.

Change the schema by adding a new file in `migrations`, not by editing one that has already been run.
