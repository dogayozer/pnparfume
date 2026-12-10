import { test } from 'node:test'
import assert from 'node:assert/strict'
import { signCustomerToken } from './customerAuth'
import { signOrderView, readOrderView, buildOrderSummary, ORDER_VIEW_COOKIE } from './orderSummary'

const req = (cookie: string) => new Request('http://x/api/orders/summary', { headers: { cookie } })

test('onay çerezi: yalnız imzalı sipariş jetonu kabul edilir', () => {
  const token = signOrderView('ord_1')
  assert.equal(readOrderView(req(`a=1; ${ORDER_VIEW_COOKIE}=${token}`)), 'ord_1')
  assert.equal(readOrderView(req('')), null)
  assert.equal(readOrderView(req(`${ORDER_VIEW_COOKIE}=${token}x`)), null)
  // başka amaçla imzalanmış jeton (müşteri oturumu) sipariş açmaz
  assert.equal(readOrderView(req(`${ORDER_VIEW_COOKIE}=${signCustomerToken('ord_1')}`)), null)
})

const order = {
  orderNumber: 'PN123',
  status: 'paid',
  paymentMethod: 'card',
  totalAmount: 1750,
  discountApplied: 500,
  customerName: 'Ayşe Yılmaz',
  customerEmail: 'a@b.com',
  customerPhone: '5551112233',
  customerAddress: 'Örnek sok. 1, Silivri İstanbul',
  items: [
    { sku: 'M12', name: 'Odunsu', price: 1000, quantity: 2, size: '50ml', imageUrl: '/m12.jpg' },
    { sku: 'W3', name: 'Çiçeksi', price: 200, quantity: 1 },
  ],
}

test('sipariş özeti: ara toplam, indirim, kargo ve toplam', () => {
  const s = buildOrderSummary(order)
  assert.equal(s.firstName, 'Ayşe')
  assert.equal(s.subtotal, 2200)
  assert.equal(s.discount, 500)
  assert.equal(s.shipping, 50)
  assert.equal(s.total, 1750)
  assert.deepEqual(s.items[0], { label: 'PN M12', name: 'Odunsu', quantity: 2, lineTotal: 2000, size: '50ml', imageUrl: '/m12.jpg' })
  assert.equal(s.items[1].imageUrl, null)
})

test('sipariş özeti: yurt dışı havalesinde kargo henüz belli değil', () => {
  const s = buildOrderSummary({ ...order, paymentMethod: 'bank_transfer_intl', totalAmount: 1700 })
  assert.equal(s.shipping, null)
})
