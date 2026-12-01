import { getInvoiceDocument, type InvoiceDocument } from '@/lib/parasutClient'

// Taslak faturası açılmış siparişlerde muhasebenin resmî faturayı (e-arşiv/e-fatura) kesip kesmediğini
// Paraşüt'ten okur (YALNIZ GET); kesildiyse numarayı ve zamanı siparişe yazar. Vercel cron saatlik çağırır.

const BATCH = 40 // tek çalıştırmada en çok kaç sipariş (sırayla istek atılır; fonksiyon süresini aşmamak için)

export type SyncOrder = { id: string; parasutInvoiceId: string | null }

export type SyncDb = {
  order: {
    findMany(args: {
      where: Record<string, unknown>
      orderBy: Record<string, string>
      take: number
      select: Record<string, boolean>
    }): Promise<SyncOrder[]>
    update(args: { where: { id: string }; data: { parasutInvoiceNo: string | null; parasutIssuedAt: Date } }): Promise<unknown>
  }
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

  const orders = await db.order.findMany({
    where: { parasutStatus: 'draft', parasutIssuedAt: null, parasutInvoiceId: { not: null } },
    orderBy: { parasutAt: 'desc' },
    take: BATCH,
    select: { id: true, parasutInvoiceId: true },
  })

  let issued = 0
  let errors = 0
  for (const o of orders) {
    try {
      if (!o.parasutInvoiceId) continue
      const doc = await getDocument(o.parasutInvoiceId)
      if (!doc.issued) continue
      await db.order.update({ where: { id: o.id }, data: { parasutInvoiceNo: doc.invoiceNo, parasutIssuedAt: now() } })
      issued++
    } catch (e) {
      errors++
      console.error('Parasut fatura eşitleme hatası:', o.id, e instanceof Error ? e.message : 'bilinmeyen hata')
    }
  }
  return { checked: orders.length, issued, errors }
}
