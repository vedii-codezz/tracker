# Progress (unattended run)

Start: 2027-01-02 02:04:23 IST. Start nothing new after 05:44 IST.

- [x] Phase 1: finish the look (`phase-1-look`, PR into `main`)
- [x] Phase 2: login and saving (`phase-2-login`)
- [ ] Phase 3: exam mode (`phase-3-exams`)
- [ ] Phase 4: quality (`phase-4-quality`)
- [ ] Phase 5: ready to launch (`phase-5-launch`)
- [ ] Strict review

## Decisions
- PRs are stacked on `main`. GitHub's default branch is still `claude/project-thread-dyh4wv` (not changed).
- Phase 1: checked 360, 390, 768, 1440 and 1920px (and both sides of each breakpoint). No sideways page scroll. Fixed phone map rows spilling at 360px.
- Known, left as is: full map labels are small (about 10px) just above 960px; AI track contrast is 2.7:1 (your design choice).
- Phase 2: added `@supabase/supabase-js`, downloaded only when the two env variables are set. One row per tick and per day, so two devices don't overwrite each other.
- Sign-in is email and password for one user you create in the dashboard (no sign-up screen).
- Progress already in the browser is not copied into Supabase (left untouched in the browser).
- Security rules were tested on an in-process Postgres (PGlite) with stand-ins for Supabase's roles and `auth.uid()`, not on real Supabase. Docker and the CLI are not installed.

## Needs you
- Create the Supabase project and follow `SUPABASE_SETUP.md`, including the logged-out write test.
