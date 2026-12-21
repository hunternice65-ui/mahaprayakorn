# Supabase setup — Mahaprayakorn

## 1. Create a project
1. Open https://supabase.com/ and create a project.
2. Choose a strong database password and store it safely.
3. In Project Settings → API, copy the Project URL and publishable/anon key for frontend use.
4. Never put the service_role/secret key in GitHub, HTML, or browser JavaScript.

## 2. Apply the schema
1. Open SQL Editor → New query in Supabase.
2. Copy all of supabase/migrations/001_initial_schema.sql into the editor.
3. Run the SQL and confirm the nine tables appear in Table Editor.

## 3. Authentication
Enable the sign-in provider(s) intended for the first release. Configure the production Site URL and allowed redirect URLs to the actual GitHub Pages URL. A profile is created automatically after Auth creates a user.

## 4. Package catalog
The packages table starts empty and inactive. Add packages only after report contents, pricing, terms and refund policy are approved. Draft codes: FREE, PREMIUM_REPORT, MEMBER_MONTH, MEMBER_YEAR. Amounts use minor currency units: THB 149 = 14900.

## 5. Security and privacy
- Obtain clear consent before storing birth date, time, place and sex data.
- RLS restricts birth profiles and charts to their owner.
- Orders, subscriptions and payments are read-only in the browser. Trusted server code must verify signed payment webhooks before updating them.
- The service_role key bypasses RLS. Keep it only on a protected server.
- Review current Free plan quotas, inactivity/pausing rules and terms; provider limits can change.

## Current stage
This migration creates the database foundation only. It does not yet connect the public website, add login UI, or enable live payments.