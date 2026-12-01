import { buildInvoicePlan, InvoiceMappingError, type ParasutOrderInput } from '@/lib/parasutInvoice'
import { createDraftSalesInvoice, ParasutError } from '@/lib/parasutClient'
import { ParasutAuthError } from '@/lib/parasutAuth'

// "Ödendi" noktalarından çağrılan tek giriş: Paraşüt'te TASLAK satış faturası açar.
// Asla throw etmez; sonuç siparişe yazılır (parasutInvoiceId / parasutStatus / parasutError).

const STALE_CLAIM_MS = 10 * 60 * 1000

export type OrderRow = ParasutOrderInput & {
  id: string
  paymentMethod: string | null
  parasutInvoiceId: string | null
  parasutStatus: string | null
  parasutError: string | null
  parasutAt: Date | null
}

type OrderPatch = Partial<Pick<OrderRow, 'parasutInvoiceId' | 'parasutStatus' | 'parasutError' | 'parasutAt'>>

export type DraftInvoiceDb = {
  order: {
    findUnique(args: { where: { id: string } }): Promise<OrderRow | null>
    updateMany(args: { where: Record<string, unknown>; data: OrderPatch }): Promise<{ count: number }>
    update(args: { where: { id: string }; data: OrderPatch }): Promise<unknown>
  }
}

export type DraftInvoiceDeps = {
  db: DraftInvoiceDb
  createInvoice: typeof createDraftSalesInvoice
  now: () => Date
}

export type DraftInvoiceResult = { status: 'created' | 'skipped' | 'error'; invoiceId?: string; reason?: string }

// Yalnız bizim ürettiğimiz, gizli değer içermeyen hata mesajları siparişe yazılır.
function safeMessage(e: unknown): string {
  if (e instanceof ParasutError || e instanceof ParasutAuthError || e instanceof InvoiceMappingError) return e.message.slice(0, 300)
  return 'Beklenmeyen hata, ayrıntı sunucu kaydında'
}

export async function createParasutDraftInvoice(orderId: string, deps?: Partial<DraftInvoiceDeps>): Promise<DraftInvoiceResult> {
  try {
    const db = deps?.db ?? ((await import('@/lib/prisma')).prisma as unknown as DraftInvoiceDb)
    const createInvoice = deps?.createInvoice ?? createDraftSalesInvoice
    const now = deps?.now ?? (() => new Date())

    const order = await db.order.findUnique({ where: { id: orderId } })
    if (!order) return { status: 'error', reason: 'order_not_found' }
    if (order.paymentMethod === 'bank_transfer_intl') return { status: 'skipped', reason: 'international' }
    if (order.parasutInvoiceId) return { status: 'skipped', reason: 'already_invoiced' }

    // Atomik kilit: aynı anda gelen ikinci çağrı (PayTR tekrarı + admin tıklaması) count=0 alır ve vazgeçer.
    const claim = await db.order.updateMany({
      where: {
        id: orderId,
        parasutInvoiceId: null,
        OR: [
          { parasutStatus: null },
          { parasutStatus: 'error' },
          { parasutStatus: 'creating', parasutAt: { lt: new Date(now().getTime() - STALE_CLAIM_MS) } },
        ],
      },
      data: { parasutStatus: 'creating', parasutAt: now() },
    })
    if (claim.count !== 1) return { status: 'skipped', reason: 'in_progress' }

    const fail = async (e: unknown): Promise<DraftInvoiceResult> => {
      const msg = safeMessage(e)
      console.error('Parasut taslak fatura hatası:', orderId, msg)
      await db.order.update({ where: { id: orderId }, data: { parasutStatus: 'error', parasutError: msg, parasutAt: now() } })
      return { status: 'error', reason: msg }
    }

    let plan
    try {
      plan = buildInvoicePlan(order)
    } catch (e) {
      return await fail(e)
    }
    try {
      const { invoiceId } = await createInvoice(plan)
      await db.order.update({ where: { id: orderId }, data: { parasutInvoiceId: invoiceId, parasutStatus: 'draft', parasutError: null, parasutAt: now() } })
      return { status: 'created', invoiceId }
    } catch (e) {
      return await fail(e)
    }
  } catch (e) {
    console.error('Parasut taslak fatura beklenmeyen hata:', orderId, e instanceof Error ? e.message : 'bilinmeyen')
    return { status: 'error', reason: 'unexpected' }
  }
}
