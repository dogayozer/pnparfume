import test from 'node:test'
import assert from 'node:assert/strict'
import { syncTrendyolOrders, istanbulDayRange, summarizeOrders, type SyncStore } from './trendyolSync'
import { TrendyolError, type TrendyolPackage } from './trendyolClient'

const now = new Date('2026-12-01T12:00:00Z')
const store = (id: string): SyncStore => ({ id, name: 'S' + id, sellerId: '1' + id, apiKey: 'K' + id, apiSecret: 'SEC' + id })
const pkg = (id: number, extra: Partial<TrendyolPackage> = {}): TrendyolPackage => ({ shipmentPackageId: id, orderNumber: 'N' + id, status: 'Created', packageTotalPrice: 100, ...extra })

function makeDb(stores: SyncStore[]) {
  const rows = new Map<string, Record<string, unknown>>()
  const upserts: { where: string; update: Record<string, unknown>; create: Record<string, unknown> }[] = []
  const db = {
    marketplaceStore: { findMany: async () => stores },
    marketplaceOrder: {
      findMany: async ({ where }: { where: { trendyolOrderId: { in: string[] } } }) => where.trendyolOrderId.in.filter((i) => rows.has(i)).map((i) => ({ trendyolOrderId: i })),
      upsert: async ({ where, create, update }: { where: { trendyolOrderId: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        upserts.push({ where: where.trendyolOrderId, update, create })
        rows.set(where.trendyolOrderId, rows.has(where.trendyolOrderId) ? { ...rows.get(where.trendyolOrderId), ...update } : create)
        return {}
      },
    },
  }
  return { db, rows, upserts }
}

test('oluşturma/güncelleme sayılır; tekrar eşitlemede tek kayıt kalır', async () => {
  const { db, rows } = makeDb([store('a')])
  const fetchPackages = async () => [pkg(1), pkg(2)]
  const r1 = await syncTrendyolOrders({}, { db, fetchPackages, now: () => now })
  assert.deepEqual(r1, { stores: 1, fetched: 2, created: 2, updated: 0, errors: 0, failures: [] })
  const r2 = await syncTrendyolOrders({}, { db, fetchPackages, now: () => now })
  assert.deepEqual(r2, { stores: 1, fetched: 2, created: 0, updated: 2, errors: 0, failures: [] })
  assert.equal(rows.size, 2)
})

test('güncelleme Paraşüt alanlarına dokunmaz, oluşturma mağazaya bağlanır', async () => {
  const { db, upserts } = makeDb([store('a')])
  await syncTrendyolOrders({}, { db, fetchPackages: async () => [pkg(1)], now: () => now })
  const u = upserts[0]
  assert.ok(!Object.keys(u.update).some((k) => k.startsWith('parasut')))
  assert.ok(!('trendyolOrderId' in u.update))
  assert.equal(u.create.storeId, 'a')
  assert.equal(u.create.trendyolOrderId, '1')
})

test('bir mağazada hata diğerini durdurmaz, hata mesajı gizli değer içermez', async () => {
  const { db } = makeDb([store('a'), store('b')])
  const fetchPackages = async (s: { sellerId: string }) => {
    if (s.sellerId === '1a') throw new TrendyolError('Trendyol isteği başarısız (401)')
    return [pkg(7)]
  }
  const r = await syncTrendyolOrders({}, { db, fetchPackages, now: () => now })
  assert.equal(r.errors, 1)
  assert.equal(r.created, 1)
  assert.deepEqual(r.failures, [{ store: 'Sa', message: 'Trendyol isteği başarısız (401)' }])
})

test('aktif Trendyol mağazası yoksa açıklayıcı hata', async () => {
  const { db } = makeDb([])
  await assert.rejects(syncTrendyolOrders({}, { db, fetchPackages: async () => [], now: () => now }), /mağaza/i)
})

test('days kıskaçlanır (1–14, varsayılan 7) ve pencere 14 günden kısa kalır', async () => {
  const seen: number[] = []
  const { db } = makeDb([store('a')])
  const fetchPackages = async (_s: unknown, range: { start: Date; end: Date }) => { seen.push(range.end.getTime() - range.start.getTime()); return [] }
  for (const d of [undefined, 0, 99, 3]) await syncTrendyolOrders({ days: d }, { db, fetchPackages, now: () => now })
  const day = 86_400_000
  assert.equal(Math.round(seen[0] / day), 7)
  assert.equal(Math.round(seen[1] / day), 1)
  assert.ok(seen[2] < 14 * day && Math.round(seen[2] / day) === 14)
  assert.equal(Math.round(seen[3] / day), 3)
})

test('istanbulDayRange: İstanbul gün sınırları, geçersiz tarih null', () => {
  const r = istanbulDayRange('2026-12-01')!
  assert.equal(r.start.toISOString(), '2026-11-30T21:00:00.000Z')
  assert.equal(r.end.toISOString(), '2026-12-01T21:00:00.000Z')
  assert.equal(istanbulDayRange('2026-13-45'), null)
  assert.equal(istanbulDayRange('abc'), null)
})

test('summarizeOrders: iptaller ciroya girmez, adet tüm paketleri sayar', () => {
  const s = summarizeOrders([
    { status: 'Created', totalPrice: 100 },
    { status: 'Shipped', totalPrice: 250.5 },
    { status: 'Cancelled', totalPrice: 999 },
  ])
  assert.deepEqual(s, { count: 3, activeCount: 2, total: 350.5 })
})
