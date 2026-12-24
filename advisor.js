/**
 * Monthly allowance advice derived from OpenCode Go's three usage meters.
 *
 * The usage endpoint reports each meter as a percentage of its own limit, not
 * as a currency amount. OpenCode documents the weekly limit as 50% of the
 * monthly allowance (and the 5-hour limit as 20%), so one monthly allowance is
 * treated as 100 units and the weekly cap as 50 units. These are deliberately
 * estimates: the calculation does not model the 5-hour throttle, request
 * prices, or how quickly the remaining allowance can actually be spent.
 */

export const DEFAULT_WEEKLY_SHARE_OF_MONTHLY = 0.5

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const EPSILON = 1e-9

function clampPercent(value) {
  return Math.min(100, Math.max(0, value))
}

function usableWindow(window, now) {
  if (window === null || typeof window !== 'object') return null
  const resetMs =
    typeof window.resetsAt === 'string' && window.resetsAt.length > 0
      ? Date.parse(window.resetsAt)
      : NaN
  if (!Number.isFinite(resetMs) || resetMs <= now) return null
  const rawPercent = window.status === 'rate-limited' ? 100 : window.percent
  if (typeof rawPercent !== 'number' || !Number.isFinite(rawPercent)) return null
  return { percent: clampPercent(rawPercent), resetMs }
}

/**
 * Decide whether this week still needs a minimum usage target to keep the
 * current monthly allowance fully usable.
 *
 * With M = 100 monthly units and weekly share s:
 *   remaining monthly = 100 - m
 *   current weekly capacity left = s * (100 - w)
 *   each later weekly reset before the monthly reset adds another 100 * s
 *   required cumulative weekly percentage =
 *     w + (100 - m - 100 * s * k) / s
 *
 * `target` means that percentage is above what has already been used and can
 * still be reached. `unreachable` means it exceeds 100: even spending every
 * remaining weekly allowance cannot fill the month.
 *
 * @param {{ weekly?: { percent?: number, resetsAt?: string | null, status?: string | null } | null,
 *           monthly?: { percent?: number, resetsAt?: string | null, status?: string | null } | null }} windows
 * @param {number} [now]
 * @param {{ weeklyShareOfMonthly?: number }} [options]
 * @returns {{ state: 'target' | 'unreachable', targetPercent: number | null,
 *             maxPercent: number | null, validUntil: string } | null}
 */
export function deriveMonthlyAdvice(windows, now = Date.now(), options = {}) {
  if (!Number.isFinite(now)) return null
  const configuredShare = options?.weeklyShareOfMonthly
  const share =
    typeof configuredShare === 'number' &&
    Number.isFinite(configuredShare) &&
    configuredShare > 0 &&
    configuredShare <= 1
      ? configuredShare
      : DEFAULT_WEEKLY_SHARE_OF_MONTHLY

  const monthly = usableWindow(windows?.monthly, now)
  const weekly = usableWindow(windows?.weekly, now)
  if (monthly === null || weekly === null) return null

  const m = monthly.percent
  const w = weekly.percent
  if (m >= 100 - EPSILON) return null

  // A weekly reset at the exact monthly reset instant starts the next month's
  // bucket, so only resets strictly before the monthly reset add capacity here.
  const futureBuckets =
    weekly.resetMs < monthly.resetMs
      ? Math.ceil((monthly.resetMs - weekly.resetMs) / WEEK_MS)
      : 0

  const futureCapacity = 100 * share * futureBuckets
  const requiredWeeklyPercent = w + (100 - m - futureCapacity) / share
  const maxMonthlyPercent = Math.min(
    100,
    m + share * (100 - w) + futureCapacity,
  )
  const validUntil = new Date(Math.min(weekly.resetMs, monthly.resetMs)).toISOString()

  if (requiredWeeklyPercent > 100 + EPSILON) {
    return {
      state: 'unreachable',
      targetPercent: null,
      maxPercent: Math.max(0, Math.min(100, Math.floor(maxMonthlyPercent + EPSILON))),
      validUntil,
    }
  }

  if (requiredWeeklyPercent <= w + EPSILON) return null

  return {
    state: 'target',
    targetPercent: Math.min(100, Math.ceil(requiredWeeklyPercent - EPSILON)),
    maxPercent: null,
    validUntil,
  }
}
