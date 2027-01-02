# Handoff (updated 2 January 2027)

## 1. The goal

"All In" is a one-owner study tracker: a 39-week route to software engineer (DSA, core CS, AI engineering), 1 February to 31 October 2027, drawn as a metro map. The owner signs in and records progress; visitors can see it but not change it. It is online at <https://all-in-39.vercel.app>.

## 2. Where we are right now

- Live at <https://all-in-39.vercel.app>. Vercel deploys it from `main`, so every push to `main` publishes. The two Supabase values are set in Vercel.
- The last code change is PR #10 (`8d5be92`); on it `npm test` passed 31 of 31 and `npm run build` succeeded. No pull requests were open.
- Supabase is set up, and `.env.local` is filled in locally (ignored by git, never commit it).
- Step 6 of `SUPABASE_SETUP.md` passed on the real project: logged-out add, change and delete were refused on `ticks`, sign-up was refused, and the logged-out page was read-only. The same write test passed on `days` and `exams`.
- Keep keys, the owner's email and the owner's user id out of the repo.

## 3. Files you're working on

Nothing is half-done.

- `src/data.js`: saving and loading (browser storage or Supabase). `src/plan.js`: dates and streaks.
- `src/App.jsx`, `Consistency.jsx`, `Exams.jsx`, `SignIn.jsx`, `Problem.jsx`, `RouteMap.jsx`, `WeekTasks.jsx`: the page.
- `supabase/migrations/`: tables and security rules, already run on the real project.
- `SUPABASE_SETUP.md`, `DEPLOY.md`: owner's setup guides.
- `src/roadmap.json`: the plan itself. The owner has said not to edit it.

## 4. What changed

- PR #9 (which contained #4 to #8): 360px phone layout fix, owner sign-in and Supabase saving, exam mode, accessibility and tests, smaller JavaScript, link previews, deploy guide.
- PR #10: visible name changed from Tracker to All In. The `tracker()` function, the `tracker-v1` storage key, the package name and the repo name were deliberately kept. Changing the key would lose saved progress.

## 5. What failed

Nothing is failing now. Still untested or imperfect:

- No check on a real phone, with a real screen reader, or of live link previews.
- Full map labels are small just above 960px wide. The AI track is faint on black (owner's design choice). An accessibility checker flags the word order of some week names on the full map.
- "Today" follows the viewer's clock, so a far-away visitor may see a streak that differs by a day.
- Progress saved in a browser before Supabase was set up is not copied over.
- `gh pr edit` fails on this repo (Projects classic deprecation). Use `gh api -X PATCH repos/<owner>/<repo>/pulls/N`.
- The Playwright browser crashed when one script opened many pages. Split checks by width.

## 6. What comes next

1. Ride the line, on the `ride-the-line` branch, in a pull request waiting for the owner to look. Scrolling moves a camera along the full map; only the camera moves, never the trains. The owner turned down the zoom-through-a-station scene (PR #11, closed, branch `scroll-story` kept): it passed random track into an empty black screen and was over too fast. Known weak spot: some frames still drop in the two bends and the pull-back, and in the bends the current station sits high or low, because both rows are kept in view.
2. Still to check on the live site: a private window, a real phone and a link preview.
3. Optional tidy-up: the outdated "Needs you" items in `PROGRESS.md`.

"Later, not now": filling DSA days from LeetCode automatically.

---

## Rules and design decisions

Settled. Change them only if the owner asks.

**Streaks and copy:** 1 problem or 30 minutes keeps the streak; one missed day per Monday-to-Sunday week is free; exam days are stepped over. Copy is plain sentence case, with no invented stats.

**Colour** (CSS variables in `src/styles.css`)
- Page `#000000`; panels, dialog and form `#0A0A0A` or `#171717`; hover `#262626`; dividers `#262626` or `#373737`; input and tick box outlines `#8A8A8A`.
- Text: headings `#D4D4D4`, body and map labels `#A3A3A3`, secondary `#8A8A8A` on `#171717` or darker only.
- Gold `#F9BD27` is the only colour and means progress: ticked stations, trains, "This week", primary button (black text), focus rings, current streak number, heatmap (`#171717` empty, then dark to full gold).
- Tracks: Core CS `#D4D4D4`, DSA `#8A8A8A`, AI `#525252`, with AI's stations outlined in `#8A8A8A`. Milestone capsules have a `#D4D4D4` outline and black inside.
- Button hover is a darker gold. Link hover is `#D4D4D4`.

**Type**
- Instrument Serif, weight 400 only, never faux bold: h1, section h2s, dialog title, large streak numbers.
- Inter for everything else, with tabular numbers where they change or line up.

**Map and motion**
- Each track's name is written beside it at the start of every row, and on the top map beside the current week.
- One train per line, standing at the end of that line's unbroken run of ticks from week 1. It waits at a gap and moves back on untick.
- "This week" is a gold label on the top map.
- Motion: map draw-in on load, heatmap wave, tick fill. Reduced motion jumps straight to the end state.

**Accessibility:** nothing relies on colour or shade alone: tracks are named, free rest days are struck through, today is a ringed circle.

**Rejected, do not bring back**
- Oswald and Open Sans.
- Any metro line colour: amber, cyan and violet; coral for Core CS; red, green and navy with lighter edges.
- A second colour beside gold, including the old green heatmap.
- Blue-tinted grey, and pure or near-white text (`#FAFAFA`).
- Line glow, edge lines on tracks, gradients or glows in gold, gold headings or large gold areas.
- A train that follows page scrolling, section highlighting tied to it, and a single train gliding along the top map.
