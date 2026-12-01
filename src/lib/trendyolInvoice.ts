import type { InvoicePlan, InvoiceLine } from '@/lib/parasutInvoice'
import { createDraftSalesInvoice, ParasutError } from '@/lib/parasutClient'
import { ParasutAuthError } from '@/lib/parasutAuth'

// Trendyol paketi → Paraşüt TASLAK satış faturası (resmî fatura muhasebede kesilir).
// Satır tutarı Trendyol'un `lineUnitPrice × quantity` değeridir (KDV dahil kabul; canlıda paket toplamıyla doğrulanır).

const STALE_CLAIM_MS = 10 * 60 * 1000
const RETAIL_TAX_NUMBER = '11111111111' as const

export class TrendyolInvoiceError extends Error {}

export type TrendyolInvoiceOrder = {
  trendyolOrderId: string
  orderNumber: string | null
  customerName: string | null
  customerEmail: string | null
  customerPhone: string | null
  shipmentAddress: unknown
  lines: unknown
  invoiceInfo: unknown
  isCommercial: boolean
}

const round2 = (n: number) => Math.round(n * 100) / 100

type InvoiceInfo = {
  identityNumber?: string | null
  taxNumber?: string | null
  taxOffice?: string | null
  company?: string | null
  fullName?: string | null
  address?: { fullAddress?: string | null; city?: string | null; district?: string | null } | null
}

const joinAddress = (a?: { fullAddress?: string | null; district?: string | null; city?: string | null } | null) =>
  [a?.fullAddress, a?.district, a?.city].filter(Boolean).join(' ').trim()

export function buildTrendyolInvoicePlan(o: TrendyolInvoiceOrder): InvoicePlan {
  if (!Array.isArray(o.lines) || o.lines.length === 0) throw new TrendyolInvoiceError('Siparişte kalem yok')

  const lines: InvoiceLine[] = []
  for (const raw of o.lines as { productName?: unknown; barcode?: unknown; stockCode?: unknown; quantity?: unknown; lineUnitPrice?: unknown; vatRate?: unknown }[]) {
    const quantity = Number(raw?.quantity)
    const price = Number(raw?.lineUnitPrice)
    const vat = raw?.vatRate === undefined || raw?.vatRate === null ? 20 : Number(raw.vatRate)
    const code = String(raw?.barcode || raw?.stockCode || '').trim()
    const description = String(raw?.productName || code || '').trim()
    if (!description || !Number.isFinite(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0 || !Number.isFinite(vat) || vat < 0) {
      throw new TrendyolInvoiceError('Sipariş kalemi geçersiz')
    }
    const line: InvoiceLine = { description, quantity, unitPriceNet: round2(price / (1 + vat / 100)), vatRate: vat, kind: 'product' }
    if (code) line.productCode = code
    lines.push(line)
  }

  const info = (o.invoiceInfo ?? {}) as InvoiceInfo
  const orderNo = o.orderNumber || o.trendyolOrderId
  const address = joinAddress(info.address) || joinAddress(o.shipmentAddress as { fullAddress?: string; district?: string; city?: string } | null)

  let name: string
  let taxNumber: string
  let taxOffice: string | undefined
  let contactType: 'person' | 'company'
  if (o.isCommercial) {
    // Kurumsal alıcı: firma unvanı + vergi no + vergi dairesi Trendyol'dan; vergi no yoksa yanlış kimlikle fatura açılmaz.
    const vkn = String(info.taxNumber ?? '').trim()
    if (!/^\d{10,11}$/.test(vkn)) throw new TrendyolInvoiceError('Kurumsal alıcıda vergi numarası yok: faturayı Paraşüt\'ten elle kesin')
    name = (info.company || info.fullName || o.customerName || '').trim() || `Trendyol Müşterisi (${orderNo})`
    taxNumber = vkn
    taxOffice = info.taxOffice?.trim() || undefined
    contactType = 'company'
  } else {
    const tc = String(info.identityNumber ?? '').trim()
    name = (o.customerName || info.fullName || '').trim() || `Trendyol Müşterisi (${orderNo})`
    taxNumber = /^\d{11}$/.test(tc) && tc !== '00000000000' ? tc : RETAIL_TAX_NUMBER
    contactType = 'person'
  }

  return {
    contact: {
      name,
      // Trendyol e-postaları maskeli/ortak olabilir; e-posta verilmezse kişi aranmaz, her sipariş için yeni oluşturulur.
      email: '',
      phone: (o.customerPhone ?? '').trim(),
      address,
      taxNumber,
      ...(taxOffice ? { taxOffice } : {}),
      contactType,
    },
    lines,
    invoiceDiscountNet: 0,
    description: `Trendyol sipariş ${orderNo}`,
  }
}

export type TrendyolOrderRow = TrendyolInvoiceOrder & {
  id: string
  parasutInvoiceId: string | null
  parasutStatus: string | null
  parasutError: string | null
  parasutAt: Date | null
}

type OrderPatch = Partial<Pick<TrendyolOrderRow, 'parasutInvoiceId' | 'parasutStatus' | 'parasutError' | 'parasutAt'>>

export type TrendyolInvoiceDb = {
  marketplaceOrder: {
    findUnique(args: { where: { id: string } }): Promise<TrendyolOrderRow | null>
    updateMany(args: { where: Record<string, unknown>; data: OrderPatch }): Promise<{ count: number }>
    update(args: { where: { id: string }; data: OrderPatch }): Promise<unknown>
  }
}

export type TrendyolInvoiceDeps = {
  db: TrendyolInvoiceDb
  createInvoice: typeof createDraftSalesInvoice
  now: () => Date
}

export type TrendyolInvoiceResult = { status: 'created' | 'skipped' | 'error'; invoiceId?: string; reason?: string }

function safeMessage(e: unknown): string {
  if (e instanceof ParasutError || e instanceof ParasutAuthError || e instanceof TrendyolInvoiceError) return e.message.slice(0, 300)
  return 'Beklenmeyen hata, ayrıntı sunucu kaydında'
}

export async function createTrendyolDraftInvoice(id: string, deps?: Partial<TrendyolInvoiceDeps>): Promise<TrendyolInvoiceResult> {
  try {
    const db = deps?.db ?? ((await import('@/lib/prisma')).prisma as unknown as TrendyolInvoiceDb)
    const createInvoice = deps?.createInvoice ?? createDraftSalesInvoice
    const now = deps?.now ?? (() => new Date())

    const order = await db.marketplaceOrder.findUnique({ where: { id } })
    if (!order) return { status: 'error', reason: 'order_not_found' }
    if (order.parasutInvoiceId) return { status: 'skipped', reason: 'already_invoiced' }

    // Atomik kilit: aynı anda gelen ikinci çağrı count=0 alır ve vazgeçer.
    const claim = await db.marketplaceOrder.updateMany({
      where: {
        id,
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

    const fail = async (e: unknown): Promise<TrendyolInvoiceResult> => {
      const msg = safeMessage(e)
      console.error('Trendyol taslak fatura hatası:', id, msg)
      await db.marketplaceOrder.update({ where: { id }, data: { parasutStatus: 'error', parasutError: msg, parasutAt: now() } })
      return { status: 'error', reason: msg }
    }

    let plan: InvoicePlan
    try {
      plan = buildTrendyolInvoicePlan(order)
    } catch (e) {
      return await fail(e)
    }
    try {
      const { invoiceId } = await createInvoice(plan)
      await db.marketplaceOrder.update({ where: { id }, data: { parasutInvoiceId: invoiceId, parasutStatus: 'draft', parasutError: null, parasutAt: now() } })
      return { status: 'created', invoiceId }
    } catch (e) {
      return await fail(e)
    }
  } catch (e) {
    console.error('Trendyol taslak fatura beklenmeyen hata:', id, e instanceof Error ? e.message : 'bilinmeyen')
    return { status: 'error', reason: 'unexpected' }
  }
}
