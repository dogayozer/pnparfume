import test from 'node:test'
import assert from 'node:assert/strict'
import { withCustomerInvoiceInfo } from './customerOrder'

const order = {
  id: 'o1', orderNumber: 'PN-1', totalAmount: 599, status: 'paid',
  parasutInvoiceId: 'INV-123', parasutStatus: 'draft', parasutError: 'Paraşüt isteği başarısız (GET /contacts → 403)',
  parasutInvoiceNo: 'PNA2026000000012', parasutIssuedAt: new Date('2026-12-01T10:00:00Z'), parasutAt: new Date('2026-12-01T09:00:00Z'),
}

test('müşteriye giden siparişte hiçbir Paraşüt alanı kalmaz', () => {
  const out = withCustomerInvoiceInfo(order) as Record<string, unknown>
  for (const k of Object.keys(out)) assert.ok(!k.toLowerCase().startsWith('parasut'), `sızdı: ${k}`)
  assert.equal(out.orderNumber, 'PN-1')
  assert.equal(out.totalAmount, 599)
})

test('fatura kesilmişse invoiceReady true, taslak/yoksa false', () => {
  assert.equal(withCustomerInvoiceInfo(order).invoiceReady, true)
  assert.equal(withCustomerInvoiceInfo({ ...order, parasutIssuedAt: null }).invoiceReady, false)
  assert.equal(withCustomerInvoiceInfo({ id: 'o2' } as typeof order).invoiceReady, false)
})
