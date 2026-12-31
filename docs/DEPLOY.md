# Put the website online (Cloudflare)

One Cloudflare Worker serves everything on one link: the website, the backend (`/api/...`) and the Gemini recommendations.
The keys are saved in Cloudflare, so nobody who opens the link needs a key.

## 1. Prepare the database (once)

In Supabase, open **SQL Editor** and run these files in order:

1. `backend/database/schema.sql` (skip it if the tables already exist)
2. `backend/database/002_bookings_live.sql` (safe to run more than once)
3. `backend/database/003_technician_branches.sql` (safe to run more than once)

## 2. Link the database to Cloudflare (once)

1. In Supabase: **Connect -> Session pooler**, and copy the URI.
2. In the Cloudflare dashboard, create a **Hyperdrive** configuration with that URI.
   **Turn caching off.** With caching on, people would see old bookings for up to a minute.
3. Copy the Hyperdrive ID into `wrangler.jsonc`. The ID is not a secret. The URI is.

## 3. Deploy

From the main folder of the project:

```sh
npm install
npm run install:all
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put JWT_SECRET
npm run deploy
```

- `wrangler secret put` asks for the value and saves it privately in Cloudflare.
- `JWT_SECRET` is any long random text. This makes one: `node -p "crypto.randomBytes(32).toString('hex')"`
- The last command prints the website link.

After a change, run `npm run deploy` again. The keys stay saved.

## 4. Make staff accounts

Everyone who signs up is a customer.

**Technicians:** the admin opens the Admin Dashboard, clicks **Add Technician**, and gives the technician the email and password.

**The first admin:** let the person sign up, then run this in the Supabase SQL Editor:

```sql
UPDATE users SET role = 'admin' WHERE email = 'person@example.com';
```

The admin must log out and log in again. New bookings wait as Pending until the admin chooses a technician.
