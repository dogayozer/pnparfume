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

import { sanitizeCodCart } from './codOrder'
test('sanitizeCodCart: düz SKU kabul, adet 1..50 arasına çekilir', () => {
  const r = sanitizeCodCart([{ sku: 'M 3', quantity: 1e9 }, { sku: 'W 7', quantity: 0 }])
  assert.deepEqual(r && r.map((i) => i.quantity), [50, 1])
})
test('sanitizeCodCart: Extrait, Mix ve keşif kutusu reddedilir', () => {
  assert.equal(sanitizeCodCart([{ sku: 'M 3-EXTRAIT-pn50', quantity: 1 }]), null)
  assert.equal(sanitizeCodCart([{ sku: 'MIX-AB12', quantity: 1 }]), null)
  assert.equal(sanitizeCodCart([{ sku: 'DISCOVERY-5X10', quantity: 1 }]), null)
  assert.equal(sanitizeCodCart('x'), null)
})
