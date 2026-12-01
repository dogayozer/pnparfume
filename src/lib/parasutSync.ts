import { getInvoiceDocument, type InvoiceDocument } from '@/lib/parasutClient'

// Taslak faturası açılmış siparişlerde (site siparişi + Trendyol paketi) muhasebenin resmî faturayı (e-arşiv/e-fatura)
// kesip kesmediğini Paraşüt'ten okur (YALNIZ GET); kesildiyse numarayı ve zamanı siparişe yazar.
// Vercel cron saatlik çağırır; Trendyol sayfasındaki "Eşitle" de aynı fonksiyonu kullanabilir.

const BATCH = 40 // tablo başına tek çalıştırmada en çok kaç sipariş (sırayla istek atılır; fonksiyon süresini aşmamak için)

export type SyncOrder = { id: string; parasutInvoiceId: string | null }

type FindArgs = {
  where: Record<string, unknown>
  orderBy: Record<string, string>
  take: number
  select: Record<string, boolean>
}
type UpdateArgs = { where: { id: string }; data: { parasutInvoiceNo: string | null; parasutIssuedAt: Date } }
type SyncTable = {
  findMany(args: FindArgs): Promise<SyncOrder[]>
  update(args: UpdateArgs): Promise<unknown>
}

export type SyncDb = {
  order: SyncTable
  marketplaceOrder?: SyncTable
}

export type SyncDeps = {
  db: SyncDb
  getDocument: (invoiceId: string) => Promise<InvoiceDocument>
  now: () => Date
}

export async function syncParasutInvoices(deps?: Partial<SyncDeps>): Promise<{ checked: number; issued: number; errors: number }> {
  const db = deps?.db ?? ((await import('@/lib/prisma')).prisma as unknown as SyncDb)
  const getDocument = deps?.getDocument ?? ((id: string) => getInvoiceDocument(id))
  const now = deps?.now ?? (() => new Date())

  const totals = { checked: 0, issued: 0, errors: 0 }
  const tables = [db.order, db.marketplaceOrder].filter((t): t is SyncTable => !!t)

  for (const table of tables) {
    const orders = await table.findMany({
      where: { parasutStatus: 'draft', parasutIssuedAt: null, parasutInvoiceId: { not: null } },
      orderBy: { parasutAt: 'desc' },
      take: BATCH,
      select: { id: true, parasutInvoiceId: true },
    })
    totals.checked += orders.length
    for (const o of orders) {
      try {
        if (!o.parasutInvoiceId) continue
        const doc = await getDocument(o.parasutInvoiceId)
        if (!doc.issued) continue
        await table.update({ where: { id: o.id }, data: { parasutInvoiceNo: doc.invoiceNo, parasutIssuedAt: now() } })
        totals.issued++
      } catch (e) {
        totals.errors++
        console.error('Parasut fatura eşitleme hatası:', o.id, e instanceof Error ? e.message : 'bilinmeyen hata')
      }
    }
  }
  return totals
}
