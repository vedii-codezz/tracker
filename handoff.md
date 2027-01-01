# Handoff (written 2 January 2027)

## 1. The goal

A 39-week study roadmap site (1 February to 31 October 2027) drawn as a metro map. React + Vite, plain CSS, no UI library. The latest request was a 4-hour unattended run. It was interrupted just after it started, and this file was requested instead. Do not restart it without being asked. Its brief:

**Rules**
- Don't merge, force-push, deploy, create accounts, spend money or change GitHub settings. Never commit secrets.
- Keep the design: black and grey, gold as the only colour, Instrument Serif and Inter, three grey tracks, one train per line. Don't edit `src/roadmap.json`.
- Run `date`, save the start time in `PROGRESS.md`, check `date` before each task, start nothing new after 3 h 40 min.
- Don't stop to ask. Take the simplest easy-to-undo option and log it in `PROGRESS.md`. Log anything that needs the owner and move on.
- One branch and PR per phase, each built on the previous one. After each task run `npm test` and `npm run build`, commit, push, update `PROGRESS.md`.
- If the same problem beats you 3 times, log it and move on. Never weaken or delete a test.
- Don't add features that weren't asked for. Stop servers at the end and give a short summary: what's done, PRs in merge order, what couldn't be verified, decisions, what the owner must do.

**Phases**
1. Finish the look. Check 360, 390, 768, 1440 and 1920px for overlaps, cut-off labels and sideways page scroll, and fix them.
2. Login and saving with Supabase, without the owner's account:
   - SQL migration: public read, writes only for the owner's user id, row level security on every table.
   - Login, load and save behind one small data module. Without env variables the site keeps working on `localStorage`.
   - Visitors see progress but can't edit (hide the log form, disable tick boxes).
   - Clear message on a failed save, and keep what was typed. Say beside the note field that notes are public.
   - `.env.example`, ignore `.env.local`, only the project URL and anon/publishable key in the browser, never the service role key.
   - Test with a fake client; test security rules locally only if Docker and the Supabase CLI are already installed.
   - `SUPABASE_SETUP.md` with beginner steps, including turning off sign-ups and proving a logged-out visitor can't write.
3. Exam mode: a date range whose days neither break nor extend the streak. Test overlaps, single days, week boundaries and time zones.
4. Quality: keyboard use, focus order, screen reader names, contrast, reduced motion; trains with gaps, unticking, quick ticks and all 39 done; heatmap and streak dates; load speed; remove unused code and packages.
5. Launch prep: title, description, share image, favicon, clear README, `DEPLOY.md` with Vercel steps. Don't deploy.

If time is left, review every change strictly, fix real bugs and repeat.

Streak rules (from the original brief): 1 problem or 30 minutes keeps the streak; one missed day per Monday-to-Sunday week is free. Copy is plain sentence case, with no invented stats. Also from that brief: update the footer once saving is no longer browser-only. "Later, not now": filling DSA days from LeetCode automatically.

## 2. Where we are right now

- **PR #3 is merged** into `main` (merge commit `818b1d0`). PRs #1 (fonts) and #2 (motion) are merged too, and no PRs were open when this was written.
- On `main`, `npm test` passes (8 tests) and `npm run build` succeeds.
- The unattended run: only the start time was read (2 January 2027, 02:00:51 IST) and the code was read. No branch, no commit, no `PROGRESS.md`.
- No servers of ours are running.
- Docker is not installed and the Supabase CLI was not found, so database rules can't be tested locally. Node is v26.14.0.

## 3. Files you're working on

None are mid-edit. The only new file is this `handoff.md`.

| File | What it holds |
|---|---|
| `src/App.jsx` | Page layout; `load` and `save` on `localStorage` key `tracker-v1`, shaped `{done, log}`. Phase 2 replaces these. |
| `src/Consistency.jsx` | Heatmap, streak numbers, log form |
| `src/WeekTasks.jsx` | Tick boxes (this week and dialog) |
| `src/RouteMap.jsx` | Top strip map, full map, phone map, trains |
| `src/motion.js` | GSAP setup and the `useTrain` hook |
| `src/plan.js`, `src/plan.test.js` | Dates, `reached`, `streaks` and their tests. Phase 3 goes here. |
| `src/styles.css` | All colours and type as CSS variables |
| `README.md`, `index.html` | README still says login and a database come later |

## 4. What changed

- **Fonts:** Instrument Serif at weight 400 (h1, h2, dialog title, streak numbers) and Inter for everything else.
- **Motion:** GSAP heatmap wave, map draw-in, tick animation, one train per line that stands at the end of its unbroken run of ticks from week 1.
- **Colours:** black and grey, with gold `#F9BD27` only for progress and actions. Tracks: Core CS `#D4D4D4`, DSA `#8A8A8A`, AI `#525252`.
- **Names:** each track is named at the start of every row, and on the top map beside the current week.
- **Heatmap:** free rest days are struck through and today is a ringed circle.

## 5. What failed

- Nothing is failing in the code or tests.
- The Playwright browser crashed when one script opened many pages. Split checks by width and close the browser between runs.
- `gh pr edit` fails on this repo (Projects classic deprecation). Use `gh api -X PATCH repos/<owner>/<repo>/pulls/N`.
- Not verified: anything on a real phone, and widths 360, 768 and 1920px.

Known limits, accepted so far:
- The AI track is about 2.7:1 on black, and the lowest text contrast is 5.27:1 (the "A" badge).
- Scrolling the top map far from both January and the current week leaves no track names in view.

## 6. What comes next

1. Wait for the owner to say whether to run the unattended brief above, or one phase of it.
2. If yes, start Phase 1 on a new branch from `main` and create `PROGRESS.md`. Remove this file once it is out of date.
3. The owner still has to create the Supabase project, run the migration, turn off sign-ups, add `.env.local`, and deploy to Vercel.

To run the site: `npm install && npm run dev`.

## 7. Final design decisions

These are settled. Change them only if the owner asks.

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

**Accessibility**
- Nothing relies on colour or shade alone: tracks are named, free rest days are struck through, today is a ringed circle.

## 8. Rejected ideas (do not bring back)

- Oswald and Open Sans.
- Any metro line colour: amber, cyan and violet; coral for Core CS; red, green and navy with lighter edges.
- A second colour beside gold, including the old green heatmap.
- Blue-tinted greys, and pure or near-white text (`#FAFAFA`).
- Line glow, edge lines on tracks, gradients or glows in gold, gold headings or large gold areas.
- A train that follows page scrolling, section highlighting tied to it, and a single train gliding along the top map.
