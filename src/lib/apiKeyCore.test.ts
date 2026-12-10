import { test } from 'node:test'
import assert from 'node:assert/strict'
import { API_SCOPES, apiKeyProblem, generateApiKey, hashApiKey, parseScopes, readApiKey } from './apiKeyCore'

test('üretilen anahtar pnk_ ile başlar, benzersizdir ve yalnız özeti saklanır', () => {
  const a = generateApiKey()
  const b = generateApiKey()
  assert.match(a.key, /^pnk_[A-Za-z0-9_-]{43}$/)
  assert.notEqual(a.key, b.key)
  assert.equal(a.prefix, a.key.slice(0, 8))
  assert.equal(a.keyHash, hashApiKey(a.key))
  assert.match(a.keyHash, /^[0-9a-f]{64}$/)
})

test('anahtar yalnız başlıktan okunur', () => {
  const key = 'pnk_abc'
  const req = (headers: Record<string, string>, url = 'https://x.test/api') => new Request(url, { headers })
  assert.equal(readApiKey(req({ authorization: `Bearer ${key}` })), key)
  assert.equal(readApiKey(req({ 'x-api-key': key })), key)
  assert.equal(readApiKey(req({}, `https://x.test/api?key=${key}`)), null)
  // admin oturum belirteci gibi başka Bearer değerleri API anahtarı sayılmaz
  assert.equal(readApiKey(req({ authorization: 'Bearer abc.def' })), null)
})

test('geçersiz, iptal, süresi dolmuş ve yetkisiz anahtar reddedilir', () => {
  const now = new Date('2026-12-10T12:00:00Z')
  const row = { scopes: 'orders:read', revokedAt: null, expiresAt: null }
  assert.equal(apiKeyProblem(row, 'orders:read', now), null)
  assert.equal(apiKeyProblem(null, 'orders:read', now)?.status, 401)
  assert.equal(apiKeyProblem({ ...row, revokedAt: now }, 'orders:read', now)?.status, 401)
  assert.equal(apiKeyProblem({ ...row, expiresAt: new Date('2026-12-10T11:59:00Z') }, 'orders:read', now)?.status, 401)
  assert.equal(apiKeyProblem(row, 'products:read', now)?.status, 403)
})

test('yalnız okuma yetkileri vardır, tanınmayanlar atılır', () => {
  assert.deepEqual([...API_SCOPES], ['orders:read', 'products:read'])
  assert.deepEqual(parseScopes(['products:read', 'orders:write', 'orders:read', 'orders:read']), ['orders:read', 'products:read'])
  assert.deepEqual(parseScopes('orders:read'), [])
})
