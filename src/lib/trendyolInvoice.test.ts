import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrendyolInvoicePlan, createTrendyolDraftInvoice, TrendyolInvoiceError, type TrendyolInvoiceOrder, type TrendyolOrderRow } from './trendyolInvoice'
import { ParasutError } from './parasutClient'
import { ParasutAuthError } from './parasutAuth'

const round2 = (n: number) => Math.round(n * 100) / 100
const t0 = new Date('2026-12-01T10:00:00Z')

const base: TrendyolInvoiceOrder = {
  trendyolOrderId: '9876543210', orderNumber: '10101010', customerName: 'Ayşe Yılmaz', customerEmail: 'maskeli@trendyol.com', customerPhone: '5551112233',
  shipmentAddress: { fullAddress: 'Atatürk Mah. 1. Sk. No:3', district: 'Silivri', city: 'İstanbul' }, isCommercial: false,
  invoiceInfo: { identityNumber: '12345678901', fullName: 'Ayşe Yılmaz', address: { fullAddress: 'Fatura Mah. 5. Sk. No:9', city: 'Ankara', district: 'Çankaya' } },
  lines: [
    { productName: 'PN M 1', barcode: '868001', quantity: 2, lineUnitPrice: 599, vatRate: 20 },
    { productName: 'Kutu', stockCode: 'KUTU-1', quantity: 1, lineUnitPrice: 110, vatRate: 10 },
  ],
}

test('plan: satır tutarı KDV dahil → net + satırın KDV oranı, kargo satırı yok', () => {
  const p = buildTrendyolInvoicePlan(base)
  assert.equal(p.lines.length, 2)
  assert.deepEqual(p.lines[0], { description: 'PN M 1', quantity: 2, unitPriceNet: round2(599 / 1.2), vatRate: 20, kind: 'product', productCode: '868001' })
  assert.equal(p.lines[1].productCode, 'KUTU-1')
  assert.equal(p.lines[1].unitPriceNet, 100)
  assert.equal(p.lines[1].vatRate, 10)
  assert.equal(p.invoiceDiscountNet, 0)
  assert.equal(p.description, 'Trendyol sipariş 10101010')
})

test('plan: bireysel alıcı Trendyol verisindeki TC ile ve fatura adresiyle; e-posta boş (kişi birleştirilmesin)', () => {
  const p = buildTrendyolInvoicePlan(base)
  assert.equal(p.contact.taxNumber, '12345678901')
  assert.equal(p.contact.contactType, 'person')
  assert.equal(p.contact.email, '')
  assert.equal(p.contact.name, 'Ayşe Yılmaz')
  assert.equal(p.contact.phone, '5551112233')
  assert.ok(p.contact.address.includes('Fatura Mah.') && p.contact.address.includes('Çankaya') && p.contact.address.includes('Ankara'))
})

test('plan: TC yoksa/geçersizse 11111111111; fatura adresi yoksa teslimat adresi', () => {
  for (const invoiceInfo of [null, {}, { identityNumber: '123' }, { identityNumber: 'abcdefghijk' }]) {
    const p = buildTrendyolInvoicePlan({ ...base, invoiceInfo })
    assert.equal(p.contact.taxNumber, '11111111111')
    assert.ok(p.contact.address.includes('Atatürk Mah.'))
  }
})

test('plan: kurumsal alıcı firma unvanı, vergi no ve vergi dairesiyle (artık engellenmez)', () => {
  const p = buildTrendyolInvoicePlan({ ...base, isCommercial: true, invoiceInfo: { company: 'Yılmaz Ltd.', taxNumber: '1234567890', taxOffice: 'Çankaya VD', fullName: 'Ayşe Yılmaz', identityNumber: '12345678901' } })
  assert.equal(p.contact.name, 'Yılmaz Ltd.')
  assert.equal(p.contact.taxNumber, '1234567890')
  assert.equal(p.contact.taxOffice, 'Çankaya VD')
  assert.equal(p.contact.contactType, 'company')
})

test('plan: kurumsal ama vergi no yok → TrendyolInvoiceError (yanlış kimlikle fatura açılmaz)', () => {
  assert.throws(() => buildTrendyolInvoicePlan({ ...base, isCommercial: true, invoiceInfo: { company: 'X Ltd.' } }), (e: Error) => e instanceof TrendyolInvoiceError && /vergi/i.test(e.message))
})

test('plan: ad yoksa "Trendyol Müşterisi (sipariş no)", ürün adı yoksa barkod', () => {
  const p = buildTrendyolInvoicePlan({ ...base, customerName: null, invoiceInfo: null, lines: [{ barcode: '868001', quantity: 1, lineUnitPrice: 120, vatRate: 20 }] })
  assert.equal(p.contact.name, 'Trendyol Müşterisi (10101010)')
  assert.equal(p.lines[0].description, '868001')
  assert.equal(p.lines[0].productCode, '868001')
})

test('plan: kalem yok/bozuk → TrendyolInvoiceError', () => {
  for (const lines of [null, [], 'x', [{ productName: 'A', quantity: 0, lineUnitPrice: 5 }], [{ productName: 'A', quantity: 1 }]]) {
    assert.throws(() => buildTrendyolInvoicePlan({ ...base, lines }), TrendyolInvoiceError)
  }
})

function matches(row: Record<string, any>, where: Record<string, any>): boolean {
  return Object.entries(where).every(([k, v]) => {
    if (k === 'OR') return (v as Record<string, any>[]).some((w) => matches(row, w))
    const cur = row[k]
    if (v && typeof v === 'object' && !(v instanceof Date) && 'lt' in v) return cur != null && cur < v.lt
    return cur === v
  })
}
const orderRow = (over: Partial<TrendyolOrderRow> = {}): TrendyolOrderRow => ({ id: 'm1', ...base, parasutInvoiceId: null, parasutStatus: null, parasutError: null, parasutAt: null, ...over })
function makeDb(order: TrendyolOrderRow | null) {
  const state = { order }
  const db = {
    marketplaceOrder: {
      findUnique: async () => (state.order ? { ...state.order } : null),
      updateMany: async ({ where, data }: { where: Record<string, any>; data: Partial<TrendyolOrderRow> }) => {
        if (!state.order || !matches(state.order, where)) return { count: 0 }
        state.order = { ...state.order, ...data }
        return { count: 1 }
      },
      update: async ({ data }: { data: Partial<TrendyolOrderRow> }) => { state.order = { ...state.order!, ...data }; return state.order },
    },
  }
  return { state, db }
}
const ok = (c: { n: number }) => async () => { c.n++; await new Promise((r) => setImmediate(r)); return { invoiceId: 'INV-T1' } }

test('taslak fatura: başarı → fatura no yazılır, durum draft', async () => {
  const { state, db } = makeDb(orderRow())
  const c = { n: 0 }
  const r = await createTrendyolDraftInvoice('m1', { db, createInvoice: ok(c), now: () => t0 })
  assert.deepEqual(r, { status: 'created', invoiceId: 'INV-T1' })
  assert.equal(state.order!.parasutInvoiceId, 'INV-T1')
  assert.equal(state.order!.parasutStatus, 'draft')
})

test('taslak fatura: zaten faturalıysa atlanır; eşzamanlı iki çağrıda tek fatura', async () => {
  const done = makeDb(orderRow({ parasutInvoiceId: 'X', parasutStatus: 'draft' }))
  const c1 = { n: 0 }
  assert.equal((await createTrendyolDraftInvoice('m1', { db: done.db, createInvoice: ok(c1), now: () => t0 })).status, 'skipped')
  assert.equal(c1.n, 0)

  const { db } = makeDb(orderRow())
  const c2 = { n: 0 }
  const deps = { db, createInvoice: ok(c2), now: () => t0 }
  const [a, b] = await Promise.all([createTrendyolDraftInvoice('m1', deps), createTrendyolDraftInvoice('m1', deps)])
  assert.equal(c2.n, 1)
  assert.deepEqual([a.status, b.status].sort(), ['created', 'skipped'])
})

test('taslak fatura: kurumsal alıcıda vergi no yoksa → error durumu ve açıklama, istemci çağrılmaz', async () => {
  const { state, db } = makeDb(orderRow({ isCommercial: true, invoiceInfo: { company: 'X Ltd.' } }))
  const c = { n: 0 }
  const r = await createTrendyolDraftInvoice('m1', { db, createInvoice: ok(c), now: () => t0 })
  assert.equal(r.status, 'error')
  assert.match(state.order!.parasutError!, /vergi/i)
  assert.equal(c.n, 0)
})

test('taslak fatura: Paraşüt/auth hatası kısa mesajla kaydedilir, beklenmeyen hata sızdırmaz, throw yok', async () => {
  for (const err of [new ParasutError('Paraşüt isteği başarısız (POST /sales_invoices → 422)'), new ParasutAuthError('Paraşüt bağlı değil')]) {
    const { state, db } = makeDb(orderRow())
    const r = await createTrendyolDraftInvoice('m1', { db, createInvoice: async () => { throw err }, now: () => t0 })
    assert.equal(r.status, 'error')
    assert.equal(state.order!.parasutError, err.message)
  }
  const { state, db } = makeDb(orderRow())
  await createTrendyolDraftInvoice('m1', { db, createInvoice: async () => { throw new Error('TOKEN-SIR iç hata') }, now: () => t0 })
  assert.ok(!state.order!.parasutError!.includes('TOKEN-SIR'))
})

test('taslak fatura: bilinmeyen sipariş → order_not_found', async () => {
  const { db } = makeDb(null)
  assert.deepEqual(await createTrendyolDraftInvoice('yok', { db, createInvoice: ok({ n: 0 }), now: () => t0 }), { status: 'error', reason: 'order_not_found' })
})
