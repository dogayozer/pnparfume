import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickText, formatMoney } from './langText'

test('pickText: tr her zaman tr', () => {
  assert.equal(pickText('tr', { tr: 'Sepet', en: 'Cart' }), 'Sepet')
})
test('pickText: en yoksa tr', () => {
  assert.equal(pickText('en', { tr: 'Sepet' }), 'Sepet')
})
test('pickText: ar yoksa en, o da yoksa tr', () => {
  assert.equal(pickText('ar', { tr: 'Sepet', en: 'Cart' }), 'Cart')
  assert.equal(pickText('ar', { tr: 'Sepet' }), 'Sepet')
})
test('pickText: mk/sq yoksa en, o da yoksa tr', () => {
  assert.equal(pickText('mk', { tr: 'Sepet', en: 'Cart' }), 'Cart')
  assert.equal(pickText('sq', { tr: 'Sepet', en: 'Cart' }), 'Cart')
  assert.equal(pickText('mk', { tr: 'Sepet' }), 'Sepet')
})
test('pickText: mk/sq varsa kendi metni', () => {
  assert.equal(pickText('mk', { tr: 'Sepet', en: 'Cart', mk: 'Кошничка', sq: 'Shporta' }), 'Кошничка')
  assert.equal(pickText('sq', { tr: 'Sepet', en: 'Cart', mk: 'Кошничка', sq: 'Shporta' }), 'Shporta')
})
test('formatMoney: tr sitede tr dili ₺, diğer diller USD', () => {
  assert.equal(formatMoney(599, 'tr', 'tr'), `${(599).toLocaleString('tr-TR')} ₺`)
  assert.equal(formatMoney(5000, 'en', 'tr'), '$100')
})
test('formatMoney: mk sitede dil ne olursa olsun ден.', () => {
  for (const l of ['mk', 'sq', 'en'] as const) {
    const s = formatMoney(1250, l, 'mk')
    assert.ok(s.endsWith('ден.'), s)
    assert.ok(!s.includes('₺') && !s.includes('$'), s)
  }
})
