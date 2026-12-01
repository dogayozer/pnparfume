import test from 'node:test'
import assert from 'node:assert/strict'
import { createParasutDraftInvoice, type OrderRow } from './parasutDraftInvoice'
import { ParasutError } from './parasutClient'
import { ParasutAuthError } from './parasutAuth'

const t0 = new Date('2026-12-01T10:00:00Z')

const baseOrder = (over: Partial<OrderRow> = {}): OrderRow => ({
  id: 'o1', orderNumber: 'PN-1001', totalAmount: 1946, discountApplied: 0,
  customerName: 'Ayşe', customerEmail: 'a@b.com', customerPhone: '0555', customerAddress: 'İstanbul',
  items: [{ sku: 'Pien M 1', quantity: 2, price: 599 }, { sku: 'M 81', quantity: 1, price: 699 }],
  paymentMethod: 'card', parasutInvoiceId: null, parasutStatus: null, parasutError: null, parasutAt: null,
  ...over,
})

function matches(row: Record<string, any>, where: Record<string, any>): boolean {
  return Object.entries(where).every(([k, v]) => {
    if (k === 'OR') return (v as Record<string, any>[]).some((w) => matches(row, w))
    const cur = row[k]
    if (v && typeof v === 'object' && !(v instanceof Date) && 'lt' in v) return cur != null && cur < v.lt
    return cur === v
  })
}

function makeDb(order: OrderRow | null) {
  const state = { order }
  const db = {
    order: {
      findUnique: async () => (state.order ? { ...state.order } : null),
      updateMany: async ({ where, data }: { where: Record<string, any>; data: Partial<OrderRow> }) => {
        if (!state.order || !matches(state.order, where)) return { count: 0 }
        state.order = { ...state.order, ...data }
        return { count: 1 }
      },
      update: async ({ data }: { data: Partial<OrderRow> }) => {
        state.order = { ...state.order!, ...data }
        return state.order
      },
    },
  }
  return { state, db }
}

const ok = (calls: { n: number }) => async () => {
  calls.n++
  await new Promise((r) => setImmediate(r))
  return { invoiceId: 'INV-1' }
}

test('yurt dışı havale siparişi atlanır, istemci çağrılmaz', async () => {
  const { db } = makeDb(baseOrder({ paymentMethod: 'bank_transfer_intl' }))
  const calls = { n: 0 }
  const r = await createParasutDraftInvoice('o1', { db, createInvoice: ok(calls), now: () => t0 })
  assert.equal(r.status, 'skipped')
  assert.equal(calls.n, 0)
})

test('başarı: fatura no yazılır, durum draft, hata temiz', async () => {
  const { state, db } = makeDb(baseOrder({ parasutStatus: 'error', parasutError: 'eski hata' }))
  const calls = { n: 0 }
  const r = await createParasutDraftInvoice('o1', { db, createInvoice: ok(calls), now: () => t0 })
  assert.deepEqual(r, { status: 'created', invoiceId: 'INV-1' })
  assert.equal(state.order!.parasutInvoiceId, 'INV-1')
  assert.equal(state.order!.parasutStatus, 'draft')
  assert.equal(state.order!.parasutError, null)
})

test('zaten faturası olan sipariş atlanır', async () => {
  const { db } = makeDb(baseOrder({ parasutInvoiceId: 'X', parasutStatus: 'draft' }))
  const calls = { n: 0 }
  const r = await createParasutDraftInvoice('o1', { db, createInvoice: ok(calls), now: () => t0 })
  assert.equal(r.status, 'skipped')
  assert.equal(calls.n, 0)
})

test('eşzamanlı iki çağrıda yalnızca bir fatura açılır', async () => {
  const { state, db } = makeDb(baseOrder())
  const calls = { n: 0 }
  const deps = { db, createInvoice: ok(calls), now: () => t0 }
  const [a, b] = await Promise.all([createParasutDraftInvoice('o1', deps), createParasutDraftInvoice('o1', deps)])
  assert.equal(calls.n, 1)
  assert.deepEqual([a.status, b.status].sort(), ['created', 'skipped'])
  assert.equal(state.order!.parasutStatus, 'draft')
})

test('taze "creating" kilidi atlanır; 10 dk'+"'"+'dan eski kilit yeniden alınır', async () => {
  const fresh = makeDb(baseOrder({ parasutStatus: 'creating', parasutAt: new Date(t0.getTime() - 60_000) }))
  const c1 = { n: 0 }
  assert.equal((await createParasutDraftInvoice('o1', { db: fresh.db, createInvoice: ok(c1), now: () => t0 })).status, 'skipped')
  assert.equal(c1.n, 0)
  const stale = makeDb(baseOrder({ parasutStatus: 'creating', parasutAt: new Date(t0.getTime() - 11 * 60_000) }))
  const c2 = { n: 0 }
  assert.equal((await createParasutDraftInvoice('o1', { db: stale.db, createInvoice: ok(c2), now: () => t0 })).status, 'created')
  assert.equal(c2.n, 1)
})

test('istemci/auth hatası → error durumu, kısa mesaj, throw yok', async () => {
  for (const err of [new ParasutError('Paraşüt isteği başarısız (500)'), new ParasutAuthError('Paraşüt bağlı değil')]) {
    const { state, db } = makeDb(baseOrder())
    const r = await createParasutDraftInvoice('o1', { db, createInvoice: async () => { throw err }, now: () => t0 })
    assert.equal(r.status, 'error')
    assert.equal(state.order!.parasutStatus, 'error')
    assert.equal(state.order!.parasutError, err.message)
    assert.ok(state.order!.parasutError!.length <= 300)
    assert.equal(state.order!.parasutInvoiceId, null)
  }
})

test('beklenmeyen hata da throw etmez, ayrıntı sızdırmaz', async () => {
  const { state, db } = makeDb(baseOrder())
  const r = await createParasutDraftInvoice('o1', { db, createInvoice: async () => { throw new Error('SECRET-TOKEN-ABC iç hata') }, now: () => t0 })
  assert.equal(r.status, 'error')
  assert.ok(!state.order!.parasutError!.includes('SECRET-TOKEN-ABC'))
})

test('kalem yok → error, "kalem yok" mesajı, istemci çağrılmaz', async () => {
  const { state, db } = makeDb(baseOrder({ items: null }))
  const calls = { n: 0 }
  const r = await createParasutDraftInvoice('o1', { db, createInvoice: ok(calls), now: () => t0 })
  assert.equal(r.status, 'error')
  assert.match(state.order!.parasutError!, /kalem yok/i)
  assert.equal(calls.n, 0)
})

test('bilinmeyen sipariş → order_not_found', async () => {
  const { db } = makeDb(null)
  const r = await createParasutDraftInvoice('yok', { db, createInvoice: ok({ n: 0 }), now: () => t0 })
  assert.deepEqual(r, { status: 'error', reason: 'order_not_found' })
})

test('db hatası bile throw etmez', async () => {
  const db = { order: { findUnique: async () => { throw new Error('db down') }, updateMany: async () => ({ count: 0 }), update: async () => ({}) } }
  const r = await createParasutDraftInvoice('o1', { db, createInvoice: ok({ n: 0 }), now: () => t0 })
  assert.equal(r.status, 'error')
})
