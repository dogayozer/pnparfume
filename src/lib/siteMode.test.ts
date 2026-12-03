import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveSiteConfig } from './siteMode'

for (const v of [undefined, 'tr', 'xx', 'MK ', '']) {
  test(`tanımsız/yanlış değer (${JSON.stringify(v)}) tr gibi davranır`, () => {
    const c = resolveSiteConfig(v)
    assert.equal(c.mode, 'tr')
    assert.deepEqual(c.langs, ['tr', 'en', 'ar'])
    assert.equal(c.defaultLang, 'tr')
    assert.equal(c.currency, 'TRY')
    assert.deepEqual(c.paymentMethods, ['card', 'bank_transfer'])
    assert.equal(c.trIntegrations, true)
    assert.equal(c.whatsappNumber, '902127360990')
  })
}

test('mk modu mk/sq/en, MKD, yalnız kapıda ödeme, TR entegrasyonları kapalı', () => {
  const c = resolveSiteConfig('mk')
  assert.equal(c.mode, 'mk')
  assert.deepEqual(c.langs, ['mk', 'sq', 'en'])
  assert.equal(c.defaultLang, 'mk')
  assert.equal(c.currency, 'MKD')
  assert.deepEqual(c.paymentMethods, ['cod'])
  assert.equal(c.trIntegrations, false)
})

test('WhatsApp numarası yalnız rakamlara temizlenir; boşsa mk için boş', () => {
  assert.equal(resolveSiteConfig('mk', '+389 70-123 456').whatsappNumber, '38970123456')
  assert.equal(resolveSiteConfig('mk', '').whatsappNumber, '')
  assert.equal(resolveSiteConfig('mk', undefined).whatsappNumber, '')
  assert.equal(resolveSiteConfig('tr', '905551112233').whatsappNumber, '905551112233')
})

test('baseUrl: tr ve mk sitelerinin kendi adresi', () => {
  assert.equal(resolveSiteConfig('tr').baseUrl, 'https://pnparfume.com')
  assert.equal(resolveSiteConfig('mk').baseUrl, 'https://mk.pnparfume.com')
})
