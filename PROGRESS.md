# Progress (unattended run)

Start: 2027-01-02 02:04:23 IST. Start nothing new after 05:44 IST.

- [x] Phase 1: finish the look (`phase-1-look`, PR into `main`)
- [x] Phase 2: login and saving (`phase-2-login`)
- [x] Phase 3: exam mode (`phase-3-exams`)
- [x] Phase 4: quality (`phase-4-quality`)
- [x] Phase 5: ready to launch (`phase-5-launch`)
- [x] Strict review (`review-fixes`)

## Decisions
- PRs are stacked on `main`. GitHub's default branch is still `claude/project-thread-dyh4wv` (not changed).
- Phase 1: checked 360, 390, 768, 1440 and 1920px (and both sides of each breakpoint). No sideways page scroll. Fixed phone map rows spilling at 360px.
- Known, left as is: full map labels are small (about 10px) just above 960px; AI track contrast is 2.7:1 (your design choice).
- Phase 2: added `@supabase/supabase-js`, downloaded only when the two env variables are set. One row per tick and per day, so two devices don't overwrite each other.
- Sign-in is email and password for one user you create in the dashboard (no sign-up screen).
- Progress already in the browser is not copied into Supabase (left untouched in the browser).
- Security rules were tested on an in-process Postgres (PGlite) with stand-ins for Supabase's roles and `auth.uid()`, not on real Supabase. Docker and the CLI are not installed.
- Phase 3: study logged on an exam day doesn't extend the streak but still counts in "Active days". Exam days don't use up the week's free day. Visitors see the exam dates but can't change them.
- "Today" is the viewer's local date, so a visitor far away can see a streak that differs from yours by a day. Left as is.
- Phase 4: removed GSAP's ScrollTrigger (the heatmap wave now starts with an IntersectionObserver): JavaScript went from 124 kB to 107 kB gzipped. Added ticked counts to the week names screen readers hear.
- axe reports one remaining item: on the full map's middle row the spoken name ("Week 17, Graphs") orders words differently from the drawn label ("Graphs 17"). Kept the spoken form.
- The top map's labels are now hidden from screen readers; the full map gives the same information with week numbers.
- Not checked: a real screen reader or a real phone.
- Phase 5: added a share image (`public/share.png`) and link-preview tags. The image address comes from Vercel's domain at build time. Kept the existing title, description and favicon. Shortened `handoff.md` to what still applies.
- Review: fixed a sign-in error left behind after a successful sign-in, a false failure message on double-clicking Remove, and a blank page state after dismissing a load error.
- Second review pass: an old error no longer stays after a later save works, edits made after a failed save survive switching days, today keeps its exam mark, and the setup and deploy guides were corrected against current docs. Rechecked all five widths, both signed out of Supabase (browser saving) and signed in.
- Not verified: a real Supabase project (including the dashboard's "Add user" menu names), a real phone, a real screen reader, live link previews.

## Needs you
- Create the Supabase project and follow `SUPABASE_SETUP.md`, including the logged-out write test.
- Merge the pull requests following step 0 of `DEPLOY.md` (change each one's base to `main` before merging it), then deploy.
