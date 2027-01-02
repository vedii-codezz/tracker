import WEEKS from './roadmap.json' with { type: 'json' }

export { WEEKS }

// Top to bottom on the map.
export const LINES = [
  { id: 'cs', lane: -1, letter: 'C', short: 'Core CS', name: 'Core CS and design' },
  { id: 'dsa', lane: 0, letter: 'D', short: 'DSA', name: 'DSA in C++' },
  { id: 'ai', lane: 1, letter: 'A', short: 'AI', name: 'AI engineering' },
]

export const PHASES = ['Patterns', 'Structures', 'Graphs and DP', 'Low-level design', 'High-level design', 'Interviews']

// Weeks where the three lines meet.
export const INTERCHANGES = {
  8: 'Project 1',
  18: 'Project 2 live',
  23: 'First mock',
  29: 'Design mock',
  33: 'Project 3 done',
  39: 'Finish',
}

export const START = WEEKS[0].start
export const END = addDays(WEEKS.at(-1).start, 6)
// The Monday before January, where the heatmap starts, so warm-up days count too.
export const FIRST = '2026-12-28'

// Dates are 'YYYY-MM-DD' strings. Arithmetic runs in UTC so clock changes can't shift a day.
export function localISO(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
export function addDays(iso, n) {
  return new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)
}
export function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
}
export function format(iso, options) {
  return new Date(iso).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options })
}

export const weekRange = (w) => `${format(w.start, { day: 'numeric', month: 'long' })} to ${format(addDays(w.start, 6), { day: 'numeric', month: 'long' })}`

// How the ride turns scroll into distance along the track, from length `first` to `last`.
// Speed is steady as seen on screen, so a wider view covers more track, and it eases at milestones.
export function pace(first, last, viewWidth, milestones) {
  const step = (last - first) / 800
  const spent = [0]
  for (let i = 0; i < 800; i++) {
    const l = first + (i + 0.5) * step
    const slow = Math.max(0, ...milestones.map((m) => Math.cos(Math.min(1, Math.abs(l - m) / 70) * Math.PI / 2) ** 2))
    spent.push(spent[i] + step / viewWidth(l) * (1 + slow))
  }
  const share = spent.map((s) => s / spent[800])
  return {
    at(p) {
      let lo = 0
      let hi = 800
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (share[mid] <= p) lo = mid
        else hi = mid
      }
      return first + (lo + Math.min(1, Math.max(0, (p - share[lo]) / (share[hi] - share[lo])))) * step
    },
    of(l) {
      const i = Math.min(800, Math.max(0, (l - first) / step))
      const lo = Math.min(799, Math.floor(i))
      return share[lo] + (share[lo + 1] - share[lo]) * (i - lo)
    },
  }
}

// Where a line's train stands: the end of its unbroken run of ticked weeks from week 1. 0 is just before week 1.
export function reached(done, line) {
  let week = 0
  while (week < WEEKS.length && done[`${week + 1}-${line}`]) week++
  return week
}

// 0 before the plan starts, 40 after it ends.
export function weekOn(today) {
  return Math.min(WEEKS.length + 1, Math.max(0, Math.floor(daysBetween(START, today) / 7) + 1))
}

// One problem or 30 minutes is one point, and one point keeps the streak.
export function level(entry) {
  return entry ? Math.min(4, Math.floor(entry.problems + entry.minutes / 30)) : 0
}

export const isExam = (exams, day) => exams.some((x) => x.first <= day && day <= x.last)

// Streaks count active days. Exam days are stepped over: they neither add to a streak, break it,
// nor use up that week's free day. One missed day per Monday-to-Sunday week is a free rest day.
// `free` holds the rest days that kept a streak going.
export function streaks(log, today, exams = []) {
  const active = Object.keys(log).filter((d) => d <= today && level(log[d]) > 0).sort()
  let current = 0
  let max = 0
  let restWeek = null
  const free = new Set()
  for (let d = active[0]; d && d <= today; d = addDays(d, 1)) {
    if (isExam(exams, d)) continue
    if (level(log[d]) > 0) {
      max = Math.max(max, ++current)
    } else if (d !== today) {
      const week = Math.floor(daysBetween(START, d) / 7)
      if (week === restWeek) current = 0
      else if (current > 0) free.add(d)
      restWeek = week
    }
  }
  return { current, max, active: active.length, free }
}

// Every square on the heatmap, one column per Monday-to-Sunday week.
export const DAYS = Array.from({ length: daysBetween(FIRST, END) + 1 }, (_, i) => addDays(FIRST, i))
