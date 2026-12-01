import test from 'node:test'
import assert from 'node:assert/strict'
import { buildInvoicePlan, InvoiceMappingError } from './parasutInvoice'
import { productLabel } from './collections'

const round2 = (n: number) => Math.round(n * 100) / 100

const base = {
  orderNumber: 'PN-1001',
  totalAmount: 1946,
  discountApplied: 0,
  customerName: 'Ayşe Yılmaz',
  customerEmail: 'a@b.com',
  customerPhone: '05551112233',
  customerAddress: 'Silivri / İstanbul',
  items: [
    { sku: 'Pien M 1', quantity: 2, price: 599 },
    { sku: 'M 81', quantity: 1, price: 699 },
  ],
}

const grossFromPlan = (p: ReturnType<typeof buildInvoicePlan>) =>
  (p.lines.reduce((s, l) => s + l.quantity * l.unitPriceNet, 0) - p.invoiceDiscountNet) * 1.2

test('kalem açıklamaları productLabel ile, net fiyat KDV hariç, kargo ayrı satır', () => {
  const p = buildInvoicePlan(base)
  assert.equal(p.lines[0].description, productLabel('Pien M 1'))
  assert.equal(p.lines[1].description, productLabel('M 81'))
  assert.equal(p.lines[0].unitPriceNet, round2(599 / 1.2))
  assert.equal(p.lines[0].quantity, 2)
  assert.equal(p.lines[0].vatRate, 20)
  const ship = p.lines[2]
  assert.equal(ship.description, 'Kargo')
  assert.equal(ship.quantity, 1)
  assert.equal(ship.unitPriceNet, round2(49 / 1.2))
  assert.equal(p.lines[0].kind, 'product')
  assert.equal(p.lines[1].kind, 'product')
  assert.equal(ship.kind, 'shipping')
})

test('net toplam x 1.20 sipariş toplamına 0.02 TL içinde eşit', () => {
  const p = buildInvoicePlan(base)
  assert.ok(Math.abs(grossFromPlan(p) - base.totalAmount) <= 0.02)
})

test('indirim fatura düzeyi net indirim olur ve toplam yine tutar', () => {
  const o = { ...base, discountApplied: 100, totalAmount: 1846 }
  const p = buildInvoicePlan(o)
  assert.equal(p.invoiceDiscountNet, round2(100 / 1.2))
  assert.ok(Math.abs(grossFromPlan(p) - o.totalAmount) <= 0.02)
})

test('kargo negatif çıkıyorsa kargo satırı eklenmez', () => {
  const p = buildInvoicePlan({ ...base, totalAmount: 1000 })
  assert.ok(p.lines.every((l) => l.description !== 'Kargo'))
})

test('kalem yoksa InvoiceMappingError', () => {
  assert.throws(() => buildInvoicePlan({ ...base, items: null }), InvoiceMappingError)
  assert.throws(() => buildInvoicePlan({ ...base, items: [] }), InvoiceMappingError)
  assert.throws(() => buildInvoicePlan({ ...base, items: 'bozuk' }), InvoiceMappingError)
})

test('ad yoksa Perakende Müşteri (sipariş no); boş alanlar boş string', () => {
  const p = buildInvoicePlan({ ...base, customerName: null, customerEmail: null, customerPhone: null, customerAddress: null })
  assert.equal(p.contact.name, 'Perakende Müşteri (PN-1001)')
  assert.equal(p.contact.email, '')
  assert.equal(p.contact.phone, '')
  assert.equal(p.contact.address, '')
})

test('perakende alıcı TC 11111111111', () => {
  assert.equal(buildInvoicePlan(base).contact.taxNumber, '11111111111')
})
