import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'

const DAY = 24 * 60 * 60 * 1000

function fakeContext() {
  const routes = new Map()
  return {
    routes,
    ctx: {
      effect(fn) {
        const dispose = fn()
        return typeof dispose === 'function' ? dispose : () => {}
      },
      get(name) {
        if (name !== 'credentials') return undefined
        return { resolve: async () => ({ value: 'test-key', source: 'file' }) }
      },
      webServer: {
        register(route) {
          routes.set(route.path, route)
          return () => routes.delete(route.path)
        },
      },
    },
  }
}

async function readUsage(ctx, path = '/opencode-quota/v2/usage') {
  const route = ctx.routes.get(path)
  assert.ok(route, `route ${path} registered`)
  const response = {
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
    },
    end(body = '') {
      this.body = body
    },
  }
  await route.handler({ method: 'GET', url: path }, response)
  return { status: response.status, body: JSON.parse(response.body), raw: response.body }
}

test('successful usage response carries the derived advice without credentials', async () => {
  const now = Date.now()
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      usage: {
        rolling: { status: 'ok', percent: 6, resetsAt: new Date(now + 2 * 3600e3).toISOString() },
        weekly: { status: 'ok', percent: 10, resetsAt: new Date(now + 2 * DAY).toISOString() },
        monthly: { status: 'ok', percent: 10, resetsAt: new Date(now + 5 * DAY).toISOString() },
      },
    }),
  })
  try {
    const { ctx, routes } = fakeContext()
    apply(ctx, { cacheTtlMs: 0 })
    const { status, body, raw } = await readUsage({ routes })
    assert.equal(status, 200)
    assert.equal(body.ok, true)
    assert.equal(body.advice.state, 'target')
    assert.equal(body.advice.targetPercent, 90)
    assert.equal(body.advice.maxPercent, null)
    assert.equal(body.advice.validUntil, new Date(now + 2 * DAY).toISOString())
    assert.equal(raw.includes('test-key'), false)
    assert.equal(body.windows.weekly.forecast.reliable, true)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('weekly share config reaches the host advice calculation', async () => {
  const now = Date.now()
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      usage: {
        rolling: { status: 'ok', percent: 0, resetsAt: new Date(now + 3600e3).toISOString() },
        weekly: { status: 'ok', percent: 0, resetsAt: new Date(now + 2 * DAY).toISOString() },
        monthly: { status: 'ok', percent: 20, resetsAt: new Date(now + 5 * DAY).toISOString() },
      },
    }),
  })
  try {
    const { ctx, routes } = fakeContext()
    apply(ctx, { cacheTtlMs: 0, weeklyShareOfMonthly: 0.4 })
    const { body } = await readUsage({ routes })
    assert.equal(body.advice.state, 'target')
    assert.equal(body.advice.targetPercent, 100)
  } finally {
    globalThis.fetch = originalFetch
  }
})
