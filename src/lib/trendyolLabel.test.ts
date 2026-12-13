import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLabelHtml, type LabelOrder } from './trendyolLabel'

const order: LabelOrder = {
  orderNumber: '10101010', cargoProviderName: 'MNG Kargo Marketplace', shipmentTrackingNo: '7770001112223',
  customerName: 'Ayşe Yılmaz', customerPhone: '5551112233',
  shipmentAddress: { fullAddress: 'Atatürk Mah. 1. Sk. No:3', district: 'Silivri', city: 'İstanbul', postalCode: '34570' },
  lines: [{ productName: 'PN M 1', quantity: 2 }, { productName: 'Kutu', quantity: 1 }],
}

test('etiket: 10x10 cm sayfa, alıcı, adres, telefon, sipariş no, kargo, takip no ve barkod', () => {
  const html = buildLabelHtml(order)
  assert.ok(html.includes('size: 100mm 100mm'))
  for (const t of ['Ayşe Yılmaz', 'Atatürk Mah. 1. Sk. No:3', 'Silivri', 'İstanbul', '5551112233', '10101010', 'MNG Kargo Marketplace', '7770001112223']) {
    assert.ok(html.includes(t), `eksik: ${t}`)
  }
  assert.ok(html.includes('<svg') && html.includes('<rect'))
  assert.ok(html.includes('2× PN M 1') && html.includes('1× Kutu'))
  assert.ok(html.includes('PN Parfüm') && html.includes('Silivri'))
})

test('etiket: müşteri verisi HTML olarak kaçışlanır (script enjeksiyonu yok)', () => {
  const html = buildLabelHtml({ ...order, customerName: '<script>alert(1)</script>', shipmentAddress: { fullAddress: '"><img src=x onerror=alert(2)>' }, lines: [{ productName: '<b>x</b>', quantity: 1 }] })
  assert.ok(!html.includes('<script>alert(1)</script>'))
  assert.ok(!html.includes('<img src=x'))
  assert.ok(!html.includes('<b>x</b>'))
  assert.ok(html.includes('&lt;script&gt;'))
})

test('etiket: takip no yoksa veya barkodlanamıyorsa barkodsuz, açıklamayla üretilir (hata fırlatmaz)', () => {
  const none = buildLabelHtml({ ...order, shipmentTrackingNo: null })
  assert.ok(!none.includes('<rect'))
  assert.ok(none.includes('Takip no henüz yok'))
  const bad = buildLabelHtml({ ...order, shipmentTrackingNo: 'ŞŞ-1' })
  assert.ok(!bad.includes('<rect'))
  assert.ok(bad.includes('ŞŞ-1'))
})

test('etiket: eksik alanlar çökmez', () => {
  const html = buildLabelHtml({ orderNumber: null, cargoProviderName: null, shipmentTrackingNo: null, customerName: null, customerPhone: null, shipmentAddress: null, lines: null })
  assert.ok(html.includes('<html'))
})

test('etiket: pazaryeri siparişinde solda pazaryeri logosu görünür, PN Parfüm gizlenir', () => {
  const html = buildLabelHtml({ ...order, platform: 'trendyol', storeName: 'PN Merkez' })
  assert.ok(html.includes('mk-mp-badge'))
  assert.ok(html.includes('trendyol'))
  assert.ok(html.includes('PN Merkez'))
  assert.ok(!html.includes('PN Parfüm'))
})

test('etiket: showItems=false iken ürün içeriği kutusu gizlenir', () => {
  const html = buildLabelHtml(order, { showItems: false })
  assert.ok(!html.includes('Paket İçeriği'))
  assert.ok(!html.includes('PN M 1'))
  assert.ok(html.includes('Ayşe Yılmaz'))
})
