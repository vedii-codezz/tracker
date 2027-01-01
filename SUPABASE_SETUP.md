# Setting up Supabase (login and saving)

This takes about 15 minutes and fits in Supabase's free plan. Until you do it, the site saves in your browser only.

## 1. Create the project

1. Go to <https://supabase.com>, sign up, and click **New project**.
2. Give it a name, set a database password (keep it in a password manager) and pick the region closest to you.
3. Wait until the project has finished setting up.

## 2. Turn off sign-ups

Only you should have an account.

1. Open **Authentication**, then **Sign In / Providers**.
2. Turn **Allow new users to sign up** off, and save. (The menu names in this guide can move; look for the setting by its name.)
3. Leave **Anonymous sign-ins** off.

## 3. Create your account

1. Open **Authentication**, then **Users**.
2. Click **Add user**, then **Create new user**.
3. Enter your email and a long password, tick **Auto Confirm User**, and create it.
4. Click the new user and copy its **User UID**. It looks like `1b4e28ba-2fa1-11d2-883f-0016d3cca427`.

## 4. Create the tables and security rules

1. Open **SQL Editor** and click **New query**.
2. Paste the whole of `supabase/migrations/0001_progress.sql`.
3. Replace `PASTE-YOUR-USER-ID-HERE` with your User UID. Keep the quote marks around it.
4. Click **Run**. It should say "Success".
5. Do the same with `supabase/migrations/0002_exams.sql` (there is no id to replace in it).

If you forget step 3, the script fails and nothing is created. Fix it and run it again.

## 5. Connect the site

1. In Supabase, click **Connect** at the top of the project. Copy the **Project URL**.
2. Open **Settings**, then **API Keys**, and copy the **publishable** key (it starts `sb_publishable_`). Supabase is retiring the older **anon** key, so prefer the publishable one.
3. In the project folder, copy `.env.example` to `.env.local` and fill in both:

```
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=paste-the-publishable-or-anon-key
```

**Never use the `secret` or `service_role` key.** Anything starting with `VITE_` is visible to every visitor, and that key skips all the security rules.

4. Run `npm run dev` (restart it if it was already running).
5. Scroll to the bottom, click **Owner sign in**, and sign in. Tick a task, then reload the page. The tick should still be there.

Progress you saved in the browser before this step is not copied over. It stays in that browser, unused; tick those items again after signing in.

## 6. Prove a logged-out visitor can't write

Sign in first and tick at least one task, so there is something to protect. Then run these in a terminal, with your own URL and key:

```
URL=https://abcdefgh.supabase.co
KEY=your-publishable-or-anon-key

# 1. Reading works. Note what it prints.
curl "$URL/rest/v1/ticks?select=*" -H "apikey: $KEY"

# 2. Adding must fail with "permission denied".
curl -X POST "$URL/rest/v1/ticks" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"key":"39-ai","done":true}'

# 3. Changing and deleting must fail with "permission denied".
curl -X PATCH "$URL/rest/v1/ticks?done=eq.true" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"done":false}'
curl -X DELETE "$URL/rest/v1/ticks?done=eq.true" -H "apikey: $KEY"

# 4. Signing up must fail with "Signups not allowed".
curl -X POST "$URL/auth/v1/signup" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"email":"someone@example.com","password":"a-long-test-password"}'

# 5. Read again. It must print exactly what step 1 printed.
curl "$URL/rest/v1/ticks?select=*" -H "apikey: $KEY"
```

If step 2 or 3 succeeds, or step 5 differs from step 1, stop and do not deploy. Check that you ran the SQL file in full.

Also open the site in a private window: you should see your progress, with the tick boxes greyed out and no log form.

## Good to know

- **Your notes are public.** Anyone who visits can read what you write beside a day.
- Free projects pause after a period without use. If the site says it couldn't load progress, open the Supabase dashboard and restore the project.
