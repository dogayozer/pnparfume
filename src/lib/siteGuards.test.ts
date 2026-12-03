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

import { bankTransferGuard } from './siteGuards'
test('havale rotası tr modunda açık, mk modunda 404', () => {
  assert.equal(bankTransferGuard(resolveSiteConfig('tr')), null)
  assert.equal(bankTransferGuard(resolveSiteConfig('mk'))?.status, 404)
})
