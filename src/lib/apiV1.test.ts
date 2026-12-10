import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orderWhere, pageParams, toApiOrder, toApiProduct } from './apiV1'

const order = {
  orderNumber: 'PN1',
  status: 'paid',
  paymentMethod: 'card',
  totalAmount: 1150,
  discountApplied: 100,
  customerName: 'Test Kişi',
  customerEmail: 't@example.test',
  customerPhone: '5000000000',
  customerAddress: 'Test Mah. İstanbul',
  items: [{ sku: 'M12', quantity: 9, price: 1 }],
  orderItems: [{ sku: 'M12', name: 'serbest metin', quantity: 2, price: 600, size: '50ml' }],
  cargoCompany: null,
  trackingCode: null,
  parasutStatus: 'draft',
  parasutInvoiceNo: null,
  createdAt: new Date('2026-12-10T10:00:00Z'),
  updatedAt: new Date('2026-12-10T11:00:00Z'),
  ip_address: '1.2.3.4',
}

test('sipariş yanıtı: kalemler kod adıyla, kargo tutardan hesaplanır, iç alanlar sızmaz', () => {
  const o = toApiOrder(order)
  assert.deepEqual(o.items, [{ sku: 'M12', name: 'PN M12', quantity: 2, unitPrice: 600, size: '50ml' }])
  assert.equal(o.shippingCost, 50)
  assert.equal(o.currency, 'TRY')
  assert.equal(o.vatIncluded, true)
  assert.deepEqual(o.parasut, { status: 'draft', invoiceNo: null })
  assert.ok(!JSON.stringify(o).includes('1.2.3.4'))
  assert.ok(!JSON.stringify(o).includes('serbest metin'))
})

test('orderItems yoksa items alanı kullanılır', () => {
  const o = toApiOrder({ ...order, orderItems: [], totalAmount: 100, discountApplied: 0, items: [{ sku: 'M12', quantity: 1, price: 100 }] })
  assert.equal(o.items.length, 1)
  assert.equal(o.shippingCost, 0)
})

test('ürün yanıtı orijinal parfüm adını içermez', () => {
  const p = toApiProduct({ sku: 'M12', barcode: '869', gender: 'Erkek', publish_status: 'ACTIVE', updatedAt: new Date(0), original_name: 'GIZLI' } as never)
  assert.deepEqual(p, { sku: 'M12', name: 'PN M12', barcode: '869', gender: 'Erkek', status: 'ACTIVE', updatedAt: new Date(0) })
})

test('sayfalama sınırlanır, geçersiz tarih hata verir', () => {
  assert.deepEqual(pageParams(new URLSearchParams('page=0&pageSize=9999')), { page: 1, pageSize: 100 })
  assert.deepEqual(pageParams(new URLSearchParams('')), { page: 1, pageSize: 50 })
  assert.deepEqual(orderWhere(new URLSearchParams('status=paid&updatedSince=2026-12-01T00:00:00Z')), {
    where: { status: 'paid', updatedAt: { gte: new Date('2026-12-01T00:00:00Z') } },
  })
  assert.ok('error' in orderWhere(new URLSearchParams('updatedSince=dun')))
})
