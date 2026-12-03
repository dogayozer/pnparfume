import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCodCustomer } from './codOrder'

const valid = { name: 'Ana Petrova', email: 'ana@example.com', phone: '+389 70 123 456', address: 'Ul. Makedonija 1', city: 'Skopje', postalCode: '1000' }

test('geçerli girdi kabul edilir', () => {
  const r = parseCodCustomer(valid)
  assert.equal(r.ok, true)
  if (r.ok) assert.equal(r.customer.city, 'Skopje')
})
test('ad boşsa reddedilir', () => {
  assert.equal(parseCodCustomer({ ...valid, name: '  ' }).ok, false)
})
test('kısa telefon reddedilir', () => {
  assert.equal(parseCodCustomer({ ...valid, phone: '12' }).ok, false)
})
test('geçersiz e-posta reddedilir, boş e-posta kabul edilir', () => {
  assert.equal(parseCodCustomer({ ...valid, email: 'x' }).ok, false)
  assert.equal(parseCodCustomer({ ...valid, email: '' }).ok, true)
})
test('uzun adres 600 karaktere kırpılır', () => {
  const r = parseCodCustomer({ ...valid, address: 'a'.repeat(900) })
  assert.equal(r.ok && r.customer.address.length, 600)
})
test('null ve dizi girdi çökmez', () => {
  assert.equal(parseCodCustomer(null).ok, false)
  assert.equal(parseCodCustomer([]).ok, false)
  assert.equal(parseCodCustomer('x').ok, false)
})
