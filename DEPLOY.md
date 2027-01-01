# Putting the site online with Vercel

## 0. Merge the pull requests, in order

The pull requests are stacked: each one is based on the one before it. Merging them as they are would put phases 2 onwards into the wrong branch, and only phase 1 would reach `main`.

1. Merge #4 into `main` with **Create a merge commit** (not squash or rebase).
2. For #5, then #6, #7, #8 and #9: click **Edit** beside the title, change the base branch to `main`, then merge the same way.
3. Check that `main` now contains `DEPLOY.md` and `supabase/migrations/0002_exams.sql`.

Then do [SUPABASE_SETUP.md](SUPABASE_SETUP.md) too, unless you want a site that only saves in each visitor's own browser (where every visitor can tick their own copy).

## 1. Import the project

1. Go to <https://vercel.com> and sign up with your GitHub account (the free Hobby plan is enough).
2. Click **Add New**, then **Project**, and import the `tracker` repository.
3. Vercel should detect **Vite**. Leave the build command (`npm run build`) and output directory (`dist`) as they are.

## 2. Add your Supabase values

Under **Environment Variables**, add both, for Production and Preview:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | your Project URL |
| `VITE_SUPABASE_ANON_KEY` | your publishable or anon key |

**Never add the `secret` or `service_role` key.** Then click **Deploy**.

These values are built into the site, so after changing one you have to redeploy.

## 3. Check the production branch is `main`

Vercel picks `main` for production when a repository has one, even though this repository's default branch on GitHub is different. To check or change it, open **Settings**, then **Environments**, click **Production**, and look at **Branch Tracking**.

## 4. Check the live site

- Open it in a private window: your progress shows, tick boxes are greyed out, and there is no log form.
- Click **Owner sign in**, sign in, tick something, and reload.
- Run step 6 of `SUPABASE_SETUP.md` if you haven't.

## Link previews

The share image address is filled in from the domain Vercel gives the build. If a custom domain doesn't show up in previews, add `VITE_SITE_URL` (for example `https://example.com`) to the environment variables and redeploy.
