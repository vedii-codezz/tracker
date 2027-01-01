import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

test('date and streak tests pass in zones far from this one', () => {
  for (const TZ of ['UTC', 'Asia/Kolkata', 'America/Los_Angeles', 'Europe/London', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
    const env = { ...process.env, TZ }
    delete env.NODE_TEST_CONTEXT
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--test', 'src/plan.test.js'], { env, stdio: 'pipe' }), TZ)
  }
})
