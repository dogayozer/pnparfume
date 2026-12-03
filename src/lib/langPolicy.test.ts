import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveSiteConfig } from './siteMode'
import { decideLang } from './langPolicy'
import { trToMkSq } from './pagePairs'

const tr = resolveSiteConfig(undefined)
const mk = resolveSiteConfig('mk')

test('tr modu: yurt dışı ziyaretçi çerezsiz en olur ve çerez yazılır', () => {
  assert.deepEqual(decideLang({ country: 'DE', site: tr }), { lang: 'en', setCookie: true })
})
test('tr modu: geçerli çerez ülkeden önce gelir', () => {
  assert.deepEqual(decideLang({ cookie: 'tr', country: 'DE', site: tr }), { lang: 'tr', setCookie: false })
})
test('tr modu: TR ya da ülke yoksa tr', () => {
  assert.deepEqual(decideLang({ country: 'TR', site: tr }), { lang: 'tr', setCookie: false })
  assert.deepEqual(decideLang({ site: tr }), { lang: 'tr', setCookie: false })
})
test('mk modu: ülke yönlendirmesi yok, varsayılan mk', () => {
  assert.deepEqual(decideLang({ country: 'DE', site: mk }), { lang: 'mk', setCookie: false })
})
test('mk modu: geçerli çerez korunur', () => {
  assert.deepEqual(decideLang({ cookie: 'sq', site: mk }), { lang: 'sq', setCookie: false })
})
test('mk modu: geçersiz çerez mk olur ve yeniden yazılır', () => {
  assert.deepEqual(decideLang({ cookie: 'ar', site: mk }), { lang: 'mk', setCookie: true })
  assert.deepEqual(decideLang({ cookie: 'tr', site: mk }), { lang: 'mk', setCookie: true })
})
test('trToMkSq eşleşmeleri', () => {
  assert.equal(trToMkSq('/kurumsal/bayilik', 'sq'), '/sq/dealership')
  assert.equal(trToMkSq('/kurumsal/bayilik/dijital', 'mk'), '/mk/dealership')
  assert.equal(trToMkSq('/kurumsal/iletisim/', 'mk'), '/mk/contact')
  assert.equal(trToMkSq('/baska', 'mk'), null)
})
