import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAppEnv, parseEnv } from './envExport'

test('.env Paraşüt değerlerini şifre dahil açık yazar, ilgisiz sırları almaz', () => {
  const text = buildAppEnv(
    { PARASUT_CLIENT_ID: 'id', PARASUT_CLIENT_SECRET: 'a#b c', PARASUT_COMPANY_ID: '1', PARASUT_USERNAME: 'u@example.test', PARASUT_PASSWORD: "p'$x", DATABASE_URL: 'gizli' },
    'https://x.test',
  )
  assert.match(text, /^PARASUT_CLIENT_ID='id'$/m)
  assert.match(text, /^PARASUT_CLIENT_SECRET='a#b c'$/m)
  assert.match(text, /^PARASUT_PASSWORD="p'\$x"$/m)
  assert.match(text, /^PN_API_BASE_URL='https:\/\/x\.test'$/m)
  assert.match(text, /^PN_API_KEY=$/m)
  assert.ok(!text.includes('gizli'))
})

test('tanımsız değişken boş yazılır', () => {
  assert.match(buildAppEnv({}, 'https://x.test'), /^PARASUT_PASSWORD=$/m)
})

test('parseEnv ekran satırlarını tırnaksız verir, boş PN_API_KEY satırını atlar', () => {
  const rows = parseEnv(buildAppEnv({ PARASUT_CLIENT_ID: 'id', PARASUT_PASSWORD: "p'$x" }, 'https://x.test'))
  assert.deepEqual(rows[0], ['PARASUT_CLIENT_ID', 'id'])
  assert.deepEqual(rows.find(([k]) => k === 'PARASUT_PASSWORD'), ['PARASUT_PASSWORD', "p'$x"])
  assert.deepEqual(rows.at(-1), ['PN_API_BASE_URL', 'https://x.test'])
  assert.equal(rows.length, 6)
})
