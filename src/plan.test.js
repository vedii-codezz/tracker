import test from 'node:test'
import assert from 'node:assert/strict'
import { WEEKS, END, weekOn, level, streaks, addDays, daysBetween, localISO, reached, isExam, DAYS, FIRST, START, aim } from './plan.js'

const log = (...days) => Object.fromEntries(days.map((d) => [d, { problems: 1, minutes: 0 }]))

test('the roadmap is 39 consecutive weeks', () => {
  assert.equal(WEEKS.length, 39)
  WEEKS.forEach((w, i) => assert.equal(w.start, addDays('2027-02-01', i * 7)))
  assert.equal(END, '2027-10-31')
})

test('weekOn covers before, both edges and after', () => {
  assert.equal(weekOn('2027-01-02'), 0)
  assert.equal(weekOn('2027-02-01'), 1)
  assert.equal(weekOn('2027-02-07'), 1)
  assert.equal(weekOn('2027-02-08'), 2)
  assert.equal(weekOn('2027-10-31'), 39)
  assert.equal(weekOn('2027-11-01'), 40)
})

test('one problem or 30 minutes is the daily minimum', () => {
  assert.equal(level({ problems: 0, minutes: 29 }), 0)
  assert.equal(level({ problems: 0, minutes: 30 }), 1)
  assert.equal(level({ problems: 9, minutes: 0 }), 4)
})

test('streaks allow one rest day a week and ignore an unlogged today', () => {
  // Mon 1, Tue 2, (Wed rest), Thu 4, and Fri 5 is today
  assert.deepEqual(streaks(log('2027-02-01', '2027-02-02', '2027-02-04'), '2027-02-05'), { current: 3, max: 3, active: 3, free: new Set(['2027-02-03']) })
  // a second miss in the same week resets
  assert.deepEqual(streaks(log('2027-02-01', '2027-02-02', '2027-02-04', '2027-02-06'), '2027-02-06'), { current: 1, max: 3, active: 4, free: new Set(['2027-02-03']) })
  assert.deepEqual(streaks({}, '2027-02-05'), { current: 0, max: 0, active: 0, free: new Set() })
})

const ticks = (line, ...weeks) => Object.fromEntries(weeks.map((w) => [`${w}-${line}`, true]))

test('a train waits before week 1 until something is ticked', () => {
  assert.equal(reached({}, 'dsa'), 0)
  assert.equal(reached(ticks('dsa', 2, 3), 'dsa'), 0)
})

test('a train stands at the end of its unbroken run, on its own line only', () => {
  const done = ticks('dsa', 1, 2, 3)
  assert.equal(reached(done, 'dsa'), 3)
  assert.equal(reached(done, 'cs'), 0)
  assert.equal(reached(done, 'ai'), 0)
})

test('a train waits at a gap, runs on once it is filled, and moves back on untick', () => {
  const done = ticks('cs', 1, 2, 4, 5)
  assert.equal(reached(done, 'cs'), 2)
  assert.equal(reached({ ...done, '3-cs': true }, 'cs'), 5)
  assert.equal(reached({ ...done, '3-cs': true, '2-cs': false }, 'cs'), 1)
})

test('all 39 weeks done puts the train at the finish', () => {
  assert.equal(reached(ticks('ai', ...WEEKS.map((w) => w.week)), 'ai'), 39)
})

const range = (first, last = first) => ({ first, last })
const run = (days, today, ...exams) => {
  const { current, max, free } = streaks(log(...days), today, exams)
  return [current, max, [...free]]
}

test('exam days neither break nor extend a streak', () => {
  // studied 1 and 2 Feb, exams for twelve days, studied 15 Feb
  assert.deepEqual(run(['2027-02-01', '2027-02-02', '2027-02-15'], '2027-02-15', range('2027-02-03', '2027-02-14')), [3, 3, []])
  // studying during an exam does not extend it, but the day still counts as active
  const during = streaks(log('2027-02-01', '2027-02-02'), '2027-02-02', [range('2027-02-02')])
  assert.deepEqual([during.current, during.active], [1, 2])
})

test('a single exam day leaves the free day for another miss that week', () => {
  // Mon studied, Tue exam, Wed missed (free), Thu studied
  assert.deepEqual(run(['2027-02-01', '2027-02-04'], '2027-02-04', range('2027-02-02')), [2, 2, ['2027-02-03']])
  assert.deepEqual(run(['2027-02-01', '2027-02-05'], '2027-02-05', range('2027-02-02')), [1, 1, ['2027-02-03']])
})

test('overlapping and touching ranges count once', () => {
  const days = ['2027-02-01', '2027-02-12']
  assert.deepEqual(run(days, '2027-02-12', range('2027-02-02', '2027-02-08'), range('2027-02-05', '2027-02-10'), range('2027-02-11')), [2, 2, []])
  assert.equal(isExam([range('2027-02-02', '2027-02-08'), range('2027-02-03')], '2027-02-08'), true)
  assert.equal(isExam([range('2027-02-02', '2027-02-08')], '2027-02-09'), false)
})

test('the free day still resets on Monday around an exam', () => {
  // exam Wed 3 to Sat 6, then miss Sun 7 (free, week 1) and Mon 8 (free, week 2)
  assert.deepEqual(run(['2027-02-01', '2027-02-02', '2027-02-09'], '2027-02-09', range('2027-02-03', '2027-02-06')), [3, 3, ['2027-02-07', '2027-02-08']])
})

test('today inside an exam keeps the streak, and future exams change nothing', () => {
  assert.deepEqual(run(['2027-02-01'], '2027-02-20', range('2027-02-02', '2027-02-28')), [1, 1, []])
  assert.deepEqual(run(['2027-02-01'], '2027-02-01', range('2027-03-01', '2027-03-05')), [1, 1, []])
})

test('dates do not shift with the time zone or clock changes', () => {
  // run under several TZ values by the test below
  assert.equal(addDays('2027-03-13', 1), '2027-03-14')
  assert.equal(addDays('2027-03-28', 1), '2027-03-29')
  assert.equal(addDays('2027-10-31', 1), '2027-11-01')
  assert.equal(daysBetween('2027-03-01', '2027-04-01'), 31)
  assert.equal(localISO(new Date(2027, 1, 1, 0, 0)), '2027-02-01')
  assert.equal(localISO(new Date(2027, 1, 1, 23, 59)), '2027-02-01')
  assert.deepEqual(run(['2027-03-27', '2027-03-29'], '2027-03-29', range('2027-03-28')), [2, 2, []])
})

test('the heatmap runs day by day from a Monday to the last day of the plan', () => {
  assert.equal(new Date(FIRST).getUTCDay(), 1)
  assert.equal(DAYS[0], FIRST)
  assert.equal(DAYS.at(-1), END)
  DAYS.forEach((d, i) => assert.equal(d, addDays(FIRST, i)))
  assert.equal(DAYS.indexOf(START) % 7, 0) // plan weeks line up with columns
})

test('studying every day for all 39 weeks is one unbroken streak', () => {
  const all = DAYS.filter((d) => d >= START)
  const { current, max, free } = streaks(log(...all), END)
  assert.deepEqual([current, max, free.size], [273, 273, 0])
})

test('the camera never aims at gold', () => {
  // January: trains wait on the capsule until every line has moved on
  assert.equal(aim({}, 0).dx, 40)
  assert.equal(aim({ '1-cs': true, '1-dsa': true, '1-ai': true }, 0).dx, 0)
  assert.equal(aim({}, 8).dx, 0)
  assert.equal(aim({ '8-ai': true }, 8).dx, 40)
  // an ordinary week: the first unticked station, DSA then Core CS then AI, else beside them
  assert.deepEqual(aim({}, 2), { dx: 0, dy: 0, clear: 6 })
  assert.equal(aim({ '2-dsa': true }, 2).dy, -116)
  assert.equal(aim({ '2-dsa': true, '2-cs': true }, 2).dy, 116)
  assert.equal(aim({ '2-dsa': true, '2-cs': true, '2-ai': true }, 2).dx, 98)
})
