import test from 'node:test'
import assert from 'node:assert/strict'
import { syncParasutInvoices, type SyncOrder } from './parasutSync'
import type { InvoiceDocument } from './parasutClient'

const t0 = new Date('2026-12-01T10:00:00Z')
const issuedDoc = (no: string | null): InvoiceDocument => ({ issued: true, invoiceNo: no, docType: 'e_archives', docId: 'E1' })
const draftDoc: InvoiceDocument = { issued: false, invoiceNo: null, docType: null, docId: null }

function makeDb(orders: SyncOrder[]) {
  const updates: { id: string; data: { parasutInvoiceNo: string | null; parasutIssuedAt: Date } }[] = []
  const queries: unknown[] = []
  const db = {
    order: {
      findMany: async (args: unknown) => { queries.push(args); return orders },
      update: async ({ where, data }: { where: { id: string }; data: { parasutInvoiceNo: string | null; parasutIssuedAt: Date } }) => { updates.push({ id: where.id, data }); return {} },
    },
  }
  return { db, updates, queries }
}

test('kesilmiş fatura bulununca numara ve zaman yazılır; kesilmemiş taslağa dokunulmaz', async () => {
  const { db, updates } = makeDb([{ id: 'o1', parasutInvoiceId: 'I1' }, { id: 'o2', parasutInvoiceId: 'I2' }])
  const docs: Record<string, InvoiceDocument> = { I1: issuedDoc('PNA2026000000012'), I2: draftDoc }
  const r = await syncParasutInvoices({ db, getDocument: async (id) => docs[id], now: () => t0 })
  assert.deepEqual(r, { checked: 2, issued: 1, errors: 0 })
  assert.deepEqual(updates, [{ id: 'o1', data: { parasutInvoiceNo: 'PNA2026000000012', parasutIssuedAt: t0 } }])
})

test('numara gelmese de kesildi işaretlenir (numara null)', async () => {
  const { db, updates } = makeDb([{ id: 'o1', parasutInvoiceId: 'I1' }])
  await syncParasutInvoices({ db, getDocument: async () => issuedDoc(null), now: () => t0 })
  assert.equal(updates[0].data.parasutInvoiceNo, null)
  assert.equal(updates[0].data.parasutIssuedAt, t0)
})

test('bir siparişte Paraşüt hatası diğerlerini durdurmaz', async () => {
  const { db, updates } = makeDb([{ id: 'o1', parasutInvoiceId: 'I1' }, { id: 'o2', parasutInvoiceId: 'I2' }])
  const r = await syncParasutInvoices({
    db, now: () => t0,
    getDocument: async (id) => { if (id === 'I1') throw new Error('Paraşüt çöktü'); return issuedDoc('X1') },
  })
  assert.deepEqual(r, { checked: 2, issued: 1, errors: 1 })
  assert.equal(updates.length, 1)
  assert.equal(updates[0].id, 'o2')
})

test('yalnız taslak + kesilmemiş + faturası olan siparişler, en çok 40, yenisi önce sorgulanır', async () => {
  const { db, queries } = makeDb([])
  await syncParasutInvoices({ db, getDocument: async () => draftDoc, now: () => t0 })
  const q = queries[0] as { where: Record<string, unknown>; take: number; orderBy: Record<string, string> }
  assert.equal(q.where.parasutStatus, 'draft')
  assert.equal(q.where.parasutIssuedAt, null)
  assert.deepEqual(q.where.parasutInvoiceId, { not: null })
  assert.equal(q.take, 40)
  assert.deepEqual(q.orderBy, { parasutAt: 'desc' })
})

test('hiç sipariş yoksa Paraşüt çağrılmaz', async () => {
  const { db } = makeDb([])
  let called = 0
  const r = await syncParasutInvoices({ db, getDocument: async () => { called++; return draftDoc }, now: () => t0 })
  assert.deepEqual(r, { checked: 0, issued: 0, errors: 0 })
  assert.equal(called, 0)
})

test('Trendyol (MarketplaceOrder) taslakları da taranır; kesilmişse işlenir', async () => {
  const orderUpdates: string[] = []
  const mkUpdates: { id: string; no: string | null }[] = []
  const db = {
    order: {
      findMany: async () => [] as SyncOrder[],
      update: async ({ where }: { where: { id: string } }) => { orderUpdates.push(where.id); return {} },
    },
    marketplaceOrder: {
      findMany: async () => [{ id: 'm1', parasutInvoiceId: 'TI1' }, { id: 'm2', parasutInvoiceId: 'TI2' }] as SyncOrder[],
      update: async ({ where, data }: { where: { id: string }; data: { parasutInvoiceNo: string | null } }) => { mkUpdates.push({ id: where.id, no: data.parasutInvoiceNo }); return {} },
    },
  }
  const docs: Record<string, InvoiceDocument> = { TI1: issuedDoc('TRA2026000000001'), TI2: draftDoc }
  const r = await syncParasutInvoices({ db, getDocument: async (id) => docs[id], now: () => t0 })
  assert.deepEqual(r, { checked: 2, issued: 1, errors: 0 })
  assert.deepEqual(mkUpdates, [{ id: 'm1', no: 'TRA2026000000001' }])
  assert.deepEqual(orderUpdates, [])
})
