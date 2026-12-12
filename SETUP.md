# Accunet portal setup

The site works without any keys: forms fall back to email and the dashboards show a setup notice.
Follow these steps to switch on the database, logins, vendor products and image uploads.

## 1. Supabase (database + logins)

1. Create a project at https://supabase.com.
2. **SQL Editor → New query**, paste all of `supabase/schema.sql`, press **Run**.
3. **Project Settings → API Keys**, copy into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` (Project URL)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable key, `sb_publishable_...`)
   - `SUPABASE_SECRET_KEY` (secret key, `sb_secret_...`). Server only, never share it.
4. **Authentication → URL Configuration**
   - Site URL: your live address (e.g. `https://accunetinc.vercel.app`), or `http://localhost:3000` while testing.
   - Redirect URLs: add `http://localhost:3000/**` and `https://YOUR-DOMAIN/**`.
5. **Authentication → Email Templates** (so invite and reset links work with server login):
   - *Invite user*: set the link to
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/account/password`
   - *Reset password*: set the link to
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/account/password`
6. **Make yourself admin**: Authentication → Users → **Add user** (email + password, tick auto-confirm). Then in the SQL editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
7. Sign in at `/login`. You land on `/admin`.

## 2. Cloudinary (product images)

1. Create an account at https://cloudinary.com.
2. **Dashboard → API Keys**, copy into `.env.local`:
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET` (server only)
3. Optional: change `CLOUDINARY_UPLOAD_FOLDER` (default `accunet/products`).

Uploads are signed on the server, so no unsigned upload preset is needed.

## 3. Restart

Stop and start `npm run dev` after editing `.env.local`.

## 4. Going live (Vercel)

Add the same variables in **Vercel → Project → Settings → Environment Variables**, plus
`NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN`, then redeploy.

## How the pieces fit

| Website | Saved to | Managed in |
| --- | --- | --- |
| Contact form | `submissions` (type `contact`) | Admin → Inbox |
| Help desk ticket | `submissions` (type `ticket`) | Admin → Inbox |
| Remote support booking (`/book`) | `submissions` (type `booking`) | Admin → Inbox (status + payment) |
| Vendor application (`/partners`) | `vendors` (status `pending`) | Admin → Vendors (approve sends an invite email) |
| Vendor products | `products` (status `pending`) | Vendor → Products, approved in Admin → Products |
| Deal clicks (`/go/<code>`) | `clicks` | Admin → Clicks & sales, Vendor → Overview |
| Sales | `conversions` | Vendor reports or postback, Admin approves / marks paid |

### Affiliate flow

1. A visitor clicks **View deal** on `/deals` → `/go/<code>`.
2. The click is saved and the visitor is sent to the vendor's page with `?ref=accunet&click_id=<id>`.
3. The vendor reports the sale (dashboard form, or automatically with their postback URL:
   `/api/postback?key=VENDOR_KEY&click_id=...&order_id=...&amount=...`).
4. Commission = sale × product rate (or the vendor's rate). Admin approves it and marks it paid.
