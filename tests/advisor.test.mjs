import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_WEEKLY_SHARE_OF_MONTHLY,
  deriveMonthlyAdvice,
} from '../advisor.js'

const NOW = Date.UTC(2026, 11, 24, 12, 0, 0)
const DAY = 24 * 60 * 60 * 1000
const iso = (ms) => new Date(ms).toISOString()

function windows({ m = 0, w = 0, weeklyIn = 2 * DAY, monthlyIn = 8 * DAY, weeklyStatus = 'ok', monthlyStatus = 'ok' } = {}) {
  return {
    weekly: { percent: w, resetsAt: iso(NOW + weeklyIn), status: weeklyStatus },
    monthly: { percent: m, resetsAt: iso(NOW + monthlyIn), status: monthlyStatus },
  }
}

test('official ratio defaults to half the monthly allowance per week', () => {
  assert.equal(DEFAULT_WEEKLY_SHARE_OF_MONTHLY, 0.5)
})

test('two weekly buckets left: full weekly usage is required when none was used', () => {
  const advice = deriveMonthlyAdvice(windows({ m: 0, w: 0 }), NOW)
  assert.equal(advice.state, 'target')
  assert.equal(advice.targetPercent, 100)
})

test('two weekly buckets left: reports the cumulative weekly target', () => {
  const advice = deriveMonthlyAdvice(windows({ m: 10, w: 10 }), NOW)
  assert.equal(advice.state, 'target')
  assert.equal(advice.targetPercent, 90)
})

test('future weekly buckets alone can cover the rest of the month', () => {
  assert.equal(deriveMonthlyAdvice(windows({ m: 20, w: 10, monthlyIn: 15 * DAY }), NOW), null)
  assert.equal(deriveMonthlyAdvice(windows({ m: 50, w: 0 }), NOW), null)
})

test('low target still appears when the current week is required', () => {
  const advice = deriveMonthlyAdvice(windows({ m: 49.5, w: 0 }), NOW)
  assert.equal(advice.state, 'target')
  assert.equal(advice.targetPercent, 1)
})

test('missing the previous target leaves only an optimistic maximum', () => {
  const advice = deriveMonthlyAdvice(windows({ m: 45, w: 0, weeklyIn: 5 * DAY, monthlyIn: 4 * DAY }), NOW)
  assert.equal(advice.state, 'unreachable')
  assert.equal(advice.targetPercent, null)
  assert.equal(advice.maxPercent, 95)
})

test('only the current weekly bucket remains before the monthly reset', () => {
  assert.equal(deriveMonthlyAdvice(windows({ m: 60, w: 0, monthlyIn: 4 * DAY, weeklyIn: 5 * DAY }), NOW).targetPercent, 80)
  const short = deriveMonthlyAdvice(windows({ m: 40, w: 0, monthlyIn: 4 * DAY, weeklyIn: 5 * DAY }), NOW)
  assert.equal(short.state, 'unreachable')
  assert.equal(short.maxPercent, 90)
})

test('weekly reset counts only when strictly before the monthly reset', () => {
  const weeklyReset = NOW + DAY
  const exact = windows({ m: 49, w: 0, monthlyIn: DAY + 7 * DAY, weeklyIn: DAY })
  // weeklyReset + 7 days == monthlyReset: only the first reset is in this month.
  assert.equal(deriveMonthlyAdvice(exact, NOW).targetPercent, 2)

  const justInside = windows({ m: 60, w: 0, monthlyIn: DAY + 7 * DAY + 1, weeklyIn: DAY })
  assert.equal(deriveMonthlyAdvice(justInside, NOW), null)

  const justBefore = windows({ m: 40, w: 0, monthlyIn: DAY + 7 * DAY - 1, weeklyIn: DAY })
  assert.equal(deriveMonthlyAdvice(justBefore, NOW).targetPercent, 20)
})

test('monthly reset before the next weekly reset counts no future bucket', () => {
  const advice = deriveMonthlyAdvice(windows({ m: 40, w: 0, weeklyIn: 9 * DAY, monthlyIn: 4 * DAY }), NOW)
  assert.equal(advice.state, 'unreachable')
  assert.equal(advice.maxPercent, 90)
})

test('rounding is conservative for targets and optimistic maxima', () => {
  const target = deriveMonthlyAdvice(windows({ m: 49.7, w: 10 }), NOW)
  assert.equal(target.targetPercent, 11)
  const none = deriveMonthlyAdvice(windows({ m: 45.5, w: 0, monthlyIn: 4 * DAY, weeklyIn: 5 * DAY }), NOW)
  assert.equal(none.state, 'unreachable')
  assert.equal(none.maxPercent, 95)
})

test('a used-up monthly allowance or an exhausted week needs no target', () => {
  assert.equal(deriveMonthlyAdvice(windows({ m: 100, w: 100 }), NOW), null)
  assert.equal(
    deriveMonthlyAdvice(windows({ m: 90, w: 0, monthlyStatus: 'rate-limited' }), NOW),
    null,
  )
  const exhaustedWeek = deriveMonthlyAdvice(windows({ m: 20, w: 0, weeklyStatus: 'rate-limited' }), NOW)
  assert.equal(exhaustedWeek.state, 'unreachable')
  assert.equal(exhaustedWeek.maxPercent, 70)
})

test('an already exhausted week can still be on track for next week', () => {
  const advice = deriveMonthlyAdvice(windows({ m: 80, w: 0, weeklyStatus: 'rate-limited' }), NOW)
  assert.equal(advice, null)
})

test('invalid or expired reset data suppresses the advice', () => {
  assert.equal(deriveMonthlyAdvice(null, NOW), null)
  assert.equal(deriveMonthlyAdvice({}, NOW), null)
  assert.equal(deriveMonthlyAdvice(windows({ weeklyIn: 0 }), NOW), null)
  assert.equal(deriveMonthlyAdvice(windows({ monthlyIn: 0 }), NOW), null)
  assert.equal(deriveMonthlyAdvice(windows(), Number.NaN), null)
  const badDate = windows()
  badDate.weekly.resetsAt = 'not-a-date'
  assert.equal(deriveMonthlyAdvice(badDate, NOW), null)
})

test('validity ends at the earlier of the two resets', () => {
  const weeklyFirst = deriveMonthlyAdvice(windows({ m: 40, w: 0, weeklyIn: 2 * DAY, monthlyIn: 4 * DAY }), NOW)
  assert.equal(weeklyFirst.validUntil, iso(NOW + 2 * DAY))
  const monthlyFirst = deriveMonthlyAdvice(windows({ m: 40, w: 0, weeklyIn: 5 * DAY, monthlyIn: 4 * DAY }), NOW)
  assert.equal(monthlyFirst.validUntil, iso(NOW + 4 * DAY))
})

test('weekly share can be configured when the documented ratio changes', () => {
  assert.equal(deriveMonthlyAdvice(windows({ m: 20, w: 0 }), NOW).targetPercent, 60)
  const advice = deriveMonthlyAdvice(windows({ m: 20, w: 0 }), NOW, { weeklyShareOfMonthly: 0.4 })
  assert.equal(advice.state, 'target')
  assert.equal(advice.targetPercent, 100)
  assert.equal(deriveMonthlyAdvice(windows({ m: 20, w: 0 }), NOW, { weeklyShareOfMonthly: 0 }).targetPercent, 60)
  assert.equal(deriveMonthlyAdvice(windows({ m: 55, w: 0 }), NOW), null)
  assert.equal(deriveMonthlyAdvice(windows({ m: 55, w: 0 }), NOW, { weeklyShareOfMonthly: 0.4 }).targetPercent, 13)
})
