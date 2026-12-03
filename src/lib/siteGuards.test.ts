import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveSiteConfig } from './siteMode'
import { trOnlyGuard } from './siteGuards'

test('tr modunda koruma geçer', () => {
  assert.equal(trOnlyGuard(resolveSiteConfig('tr')), null)
})
test('mk modunda 404 döner', () => {
  assert.equal(trOnlyGuard(resolveSiteConfig('mk'))?.status, 404)
})
