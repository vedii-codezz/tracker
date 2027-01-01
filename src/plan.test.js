import test from 'node:test'
import assert from 'node:assert/strict'
import { WEEKS, END, weekOn, level, streaks, addDays } from './plan.js'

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
  assert.deepEqual(streaks(log('2027-02-01', '2027-02-02', '2027-02-04'), '2027-02-05'), { current: 3, max: 3, active: 3 })
  // a second miss in the same week resets
  assert.deepEqual(streaks(log('2027-02-01', '2027-02-02', '2027-02-04', '2027-02-06'), '2027-02-06'), { current: 1, max: 3, active: 4 })
  assert.deepEqual(streaks({}, '2027-02-05'), { current: 0, max: 0, active: 0 })
})
