import { fetchTrendyolPackages, packageToOrderData, TrendyolError, type OrderUpsertData, type TrendyolPackage, type TrendyolStoreCreds } from '@/lib/trendyolClient'
import { fetchHepsiburadaPackages, hbPackageToOrderData, HepsiburadaError } from '@/lib/hepsiburadaClient'

// Pazaryeri (Trendyol & Hepsiburada) siparişlerini elle "Eşitle" düğmesiyle MarketplaceOrder tablosuna yazar (Paraşüt alanlarına dokunmaz).

const DAY_MS = 86_400_000
const DEFAULT_DAYS = 7
const MAX_DAYS = 14 // Trendyol penceresi en çok 2 hafta; başlangıç 1 dk içeri alınır, pencere hep 14 günden kısa

export type SyncStore = TrendyolStoreCreds & { id: string; name: string; platform?: string }

export type SyncDb = {
  marketplaceStore: {
    findMany(args: { where: { platform?: unknown; isActive: boolean } }): Promise<SyncStore[]>
  }
  marketplaceOrder: {
    findMany(args: { where: { trendyolOrderId: { in: string[] } }; select: { trendyolOrderId: true } }): Promise<{ trendyolOrderId: string }[]>
    upsert(args: { where: { trendyolOrderId: string }; create: Record<string, unknown>; update: Record<string, unknown> }): Promise<unknown>
  }
}

export type SyncDeps = {
  db: SyncDb
  fetchPackages: (store: TrendyolStoreCreds, range: { start: Date; end: Date }) => Promise<TrendyolPackage[]>
  now: () => Date
}

export type SyncResult = {
  stores: number
  fetched: number
  created: number
  updated: number
  errors: number
  failures: { store: string; message: string }[]
}

export async function syncTrendyolOrders(opts: { days?: number }, deps?: Partial<SyncDeps>): Promise<SyncResult> {
  const db = deps?.db ?? ((await import('@/lib/prisma')).prisma as unknown as SyncDb)
  const fetchPackages = deps?.fetchPackages ?? ((s: TrendyolStoreCreds, r: { start: Date; end: Date }) => fetchTrendyolPackages(s, r))
  const now = (deps?.now ?? (() => new Date()))()

  const raw = Number(opts.days)
  const days = opts.days === undefined || !Number.isFinite(raw) ? DEFAULT_DAYS : Math.min(MAX_DAYS, Math.max(1, Math.floor(raw)))
  const range = { start: new Date(now.getTime() - days * DAY_MS + 60_000), end: now }

  const stores = await db.marketplaceStore.findMany({ where: { platform: { in: ['trendyol', 'hepsiburada'] }, isActive: true } })
  if (stores.length === 0) throw new TrendyolError('Aktif pazaryeri mağazası yok: önce Pazaryeri & Bayi API bölümünden mağaza bilgilerini girin')

  const result: SyncResult = { stores: stores.length, fetched: 0, created: 0, updated: 0, errors: 0, failures: [] }
  for (const store of stores) {
    try {
      const platform = (store.platform || 'trendyol').toLowerCase()
      let data: OrderUpsertData[] = []
      if (platform === 'hepsiburada') {
        const hbPackages = await fetchHepsiburadaPackages(store, range)
        data = hbPackages.map(hbPackageToOrderData)
      } else {
        const packages = await fetchPackages(store, range)
        data = packages.map(packageToOrderData)
      }
      const existing = new Set(
        (await db.marketplaceOrder.findMany({ where: { trendyolOrderId: { in: data.map((d) => d.trendyolOrderId) } }, select: { trendyolOrderId: true } })).map((r) => r.trendyolOrderId),
      )
      for (const d of data) {
        const { trendyolOrderId, ...fields } = d as OrderUpsertData
        await db.marketplaceOrder.upsert({
          where: { trendyolOrderId },
          create: { trendyolOrderId, storeId: store.id, ...fields },
          update: fields,
        })
        if (existing.has(trendyolOrderId)) result.updated++
        else result.created++
      }
      result.fetched += data.length
    } catch (e) {
      result.errors++
      const message = (e instanceof TrendyolError || e instanceof HepsiburadaError) ? e.message : 'Beklenmeyen hata, ayrıntı sunucu kaydında'
      if (!(e instanceof TrendyolError) && !(e instanceof HepsiburadaError)) console.error('Pazaryeri eşitleme hatası:', store.name, e instanceof Error ? e.message : 'bilinmeyen')
      result.failures.push({ store: store.name, message })
    }
  }
  return result
}

// 'YYYY-MM-DD' İstanbul gününün [başlangıç, bitiş) aralığı (UTC+3, yaz saati yok). Geçersiz tarih → null.
export function istanbulDayRange(date: string): { start: Date; end: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const start = new Date(`${date}T00:00:00+03:00`)
  if (Number.isNaN(start.getTime())) return null
  // 2026-02-30 gibi taşan tarihler Date tarafından kaydırılır; gidiş-dönüş kontrolü
  if (new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(start) !== date) return null
  return { start, end: new Date(start.getTime() + DAY_MS) }
}

// Gün özeti: adet tüm paketleri sayar; ciro iptal edilenleri içermez.
export function summarizeOrders(orders: { status: string; totalPrice: number }[]): { count: number; activeCount: number; total: number } {
  const active = orders.filter((o) => o.status !== 'Cancelled')
  const total = Math.round(active.reduce((s, o) => s + (Number(o.totalPrice) || 0), 0) * 100) / 100
  return { count: orders.length, activeCount: active.length, total }
}
