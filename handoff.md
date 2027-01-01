# Handoff (updated 2 January 2027)

The five-phase unattended run is done. `PROGRESS.md` records what was done, the decisions taken and what the owner still has to do. `README.md` describes the code.

Streak rules: 1 problem or 30 minutes keeps the streak; one missed day per Monday-to-Sunday week is free; exam days are stepped over. Copy is plain sentence case, with no invented stats. "Later, not now": filling DSA days from LeetCode automatically.

## Tool notes

- The Playwright browser crashed when one script opened many pages. Split checks by width.
- `gh pr edit` fails on this repo (Projects classic deprecation). Use `gh api -X PATCH repos/<owner>/<repo>/pulls/N`.

## Final design decisions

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

## Rejected ideas (do not bring back)

- Oswald and Open Sans.
- Any metro line colour: amber, cyan and violet; coral for Core CS; red, green and navy with lighter edges.
- A second colour beside gold, including the old green heatmap.
- Blue-tinted greys, and pure or near-white text (`#FAFAFA`).
- Line glow, edge lines on tracks, gradients or glows in gold, gold headings or large gold areas.
- A train that follows page scrolling, section highlighting tied to it, and a single train gliding along the top map.
