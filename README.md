# All In

A 39-week study roadmap (1 February to 31 October 2027) drawn as a metro map. DSA, core CS and AI engineering are three lines, and each week is a station.

- Tick off each week's tasks. One train per line moves along as you do.
- Log problems and minutes each day to keep a streak. One missed day a week is free.
- Exam mode pauses the streak for a range of dates.
- With Supabase set up, anyone can see your progress and only you can change it. Notes are public.

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev
npm test
npm run build
```

Without any setup, progress is saved in your browser.

## Guides

- [SUPABASE_SETUP.md](SUPABASE_SETUP.md): login and saving.
- [DEPLOY.md](DEPLOY.md): putting it online with Vercel.

## Where things are

| Path | What it holds |
|---|---|
| `src/roadmap.json` | Every week: tasks, links and the finish line |
| `src/plan.js` | Dates, interchange stations and streak rules |
| `src/data.js` | All loading and saving, in the browser or in Supabase |
| `src/RouteMap.jsx` | The three maps and the trains |
| `src/ride.js`, `src/RideHud.jsx` | The scroll ride along the map, and what sits over it |
| `src/Consistency.jsx`, `src/Exams.jsx` | Heatmap, streaks, daily log and exam mode |
| `src/styles.css` | Colours and type |
| `supabase/migrations/` | Database tables and security rules |
