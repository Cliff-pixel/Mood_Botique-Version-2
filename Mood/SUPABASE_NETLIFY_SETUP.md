# MOOD BOUTIQUE — Supabase & Netlify Production Setup Guide

Follow these 8 steps to connect your live PostgreSQL database, image storage, store-owner authentication, and Netlify deployment.

---

## 1. Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Choose your organization, name the project `mood-boutique`, set a strong database password, and select a region close to your customers (e.g., Frankfurt or Cape Town / EU-West).
3. Wait ~1–2 minutes for PostgreSQL and Auth services to finish provisioning.

## 2. Set Up the Database Tables & RPC Functions
1. In your Supabase Dashboard, open **SQL Editor** in the left sidebar and click **New Query**.
2. Copy the entire contents of `supabase/schema.sql` from this repository and paste it into the SQL Editor.
3. Click **Run**. This creates:
   - `admin_users` (authorized store owners only)
   - `products` and `product_images`
   - `orders` and `order_items`
   - `place_mood_order(...)` atomic PostgreSQL function (validates KES totals and stock inside a database transaction)
   - Realtime publications on `products` and `product_images` so storefront updates appear live without redeploying.

## 3. Verify the Storage Bucket
Running `supabase/schema.sql` automatically creates the public **`product-images`** storage bucket (5 MB file limit, JPEG/PNG/WebP only).
- Confirm under **Storage → Buckets** that `product-images` appears and is marked **Public**.

## 4. Security Policies (RLS) Verification
`supabase/schema.sql` enables Row Level Security on every table and storage policy:
- **Public shoppers (`anon`)**: Can read only published products (`is_published = true`) and their images, and place orders via `place_mood_order(...)`. They cannot read customer orders or mutate products.
- **Authenticated store owner (`is_admin()`)**: Verified against `public.admin_users` (`auth.uid() = user_id`) for all product writes, image uploads/deletions, and order management.
- In **Authentication → Sign In / Providers**, turn **OFF** "Allow new users to sign up" (optional extra hardening) so no one can register new Auth accounts publicly.

## 5. Create the First Administrator Account
There is intentionally **no public admin registration form**. Create the store owner account directly inside Supabase:
1. Open **Authentication → Users** in your Supabase Dashboard.
2. Click **Add User → Create New User**.
3. Enter the store owner's email and a strong password, and ensure **Auto Confirm User** is checked.
4. Copy the newly created user's **User UID** (UUID).
5. Open **SQL Editor** and run:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   VALUES ('PASTE-USER-UUID-HERE', 'owner@moodboutique.com');
   ```
6. You can now sign in at `/admin` using that email and password.

## 6. Connect Supabase to the Application
1. In Supabase Dashboard, go to **Project Settings → Data API / API Keys**.
2. Copy your **Project URL** (`https://xxxx.supabase.co`) and **anon public** key (`eyJ...`). Never copy or expose the `service_role` key in frontend files.
3. For local development, create `.env` from `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   VITE_WHATSAPP_ORDER_NUMBER=2547XXXXXXXX
   ```

## 7. Add Environment Variables in Netlify
1. Push this repository to GitHub/GitLab/Bitbucket and import it into [app.netlify.com](https://app.netlify.com) (**Add new site → Import an existing project**).
2. Netlify will automatically read `netlify.toml` (`npm run build`, publish directory `dist`, and SPA `/* -> /index.html` routing).
3. Go to **Site configuration → Environment variables** and add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
   - `VITE_WHATSAPP_ORDER_NUMBER` = your WhatsApp number in international digits without `+`

## 8. Deploy the Application
1. Trigger **Deploy site** in Netlify.
2. Visit `https://your-site.netlify.app/admin`, log in with your Supabase store owner email & password, and upload your first MOOD BOUTIQUE pieces and photographs.
3. Any product added, edited, published, unpublished, or deleted in `/admin` updates the live storefront immediately via Supabase without needing a new Netlify deploy.
