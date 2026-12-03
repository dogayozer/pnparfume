import test from 'node:test'
import assert from 'node:assert/strict'
import { codOrderEventData } from './codOrderEvent'

const base = {
  orderNumber: 'PNM1',
  totalAmount: 86.4,
  customerName: 'Ana Petrova',
  customerPhone: '+38970111222',
  customerEmail: '',
  customerAddress: 'Ul. Makedonija 1\n1000\nSkopje',
  customerNote: 'Pozvonete\nna vrata',
  items: [
    { sku: 'W 128', name: 'PN W 128', quantity: 2, price: 14.4 },
    { sku: 'M 3', name: 'PN M 3', quantity: 1, price: 57.6 },
  ],
  locale: 'mk',
}

test('cod olayı: kapıda ödeme, EUR, okunur toplam', () => {
  const d = codOrderEventData(base)
  assert.equal(d.paymentMethod, 'cod')
  assert.equal(d.paymentLabel, 'Плаќање при достава (кеш)')
  assert.equal(d.currency, 'EUR')
  assert.equal(d.totalText, '86.4 EUR')
  assert.equal(d.totalAmount, 86.4)
  assert.equal(d.locale, 'mk')
})

test('cod olayı: ürün satırları ve adet', () => {
  const d = codOrderEventData(base)
  assert.equal(d.itemCount, 3)
  assert.equal(d.itemsInline, '2 x PN W 128 — 14.4 EUR; 1 x PN M 3 — 57.6 EUR')
  assert.equal(d.itemsText.split('\n').length, 2)
})

test('cod olayı: *Inline alanları tek satır, ham alanlar korunur', () => {
  const d = codOrderEventData(base)
  assert.equal(d.customerAddressInline, 'Ul. Makedonija 1 1000 Skopje')
  assert.equal(d.customerNoteInline, 'Pozvonete na vrata')
  assert.equal(d.customerAddress, 'Ul. Makedonija 1\n1000\nSkopje')
})

test('cod olayı: bozuk ürün listesi ve eksik alanlar çökmez', () => {
  const d = codOrderEventData({ orderNumber: 'X', totalAmount: 5, items: 'bozuk' as unknown as never })
  assert.equal(d.itemCount, 0)
  assert.equal(d.itemsInline, '')
  assert.equal(d.customerName, '')
  assert.equal(d.locale, 'mk')
})
