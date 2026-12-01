import { productLabel } from '@/lib/collections'

// Sipariş → Paraşüt taslak fatura planı (saf eşleme, ağ/DB yok).
// Site fiyatları KDV dahildir; Paraşüt'e net birim fiyat + KDV oranı gönderilir.

const VAT_RATE = 20 as const
const RETAIL_TAX_NUMBER = '11111111111' as const

export type ParasutOrderInput = {
  orderNumber: string
  totalAmount: number
  discountApplied: number
  customerName: string | null
  customerEmail: string | null
  customerPhone: string | null
  customerAddress: string | null
  items: unknown
}

export type InvoiceLine = { description: string; quantity: number; unitPriceNet: number; vatRate: number; kind: 'product' | 'shipping'; productCode?: string }

export type InvoicePlan = {
  contact: { name: string; email: string; phone: string; address: string; taxNumber: string; taxOffice?: string; contactType?: 'person' | 'company' }
  lines: InvoiceLine[]
  invoiceDiscountNet: number
  description: string
}

export class InvoiceMappingError extends Error {}

const round2 = (n: number) => Math.round(n * 100) / 100
const net = (gross: number) => round2(gross / (1 + VAT_RATE / 100))

export function buildInvoicePlan(o: ParasutOrderInput): InvoicePlan {
  if (!Array.isArray(o.items) || o.items.length === 0) throw new InvoiceMappingError('Siparişte kalem yok')

  const lines: InvoiceLine[] = []
  let grossItems = 0
  for (const raw of o.items as { sku?: unknown; quantity?: unknown; price?: unknown }[]) {
    const quantity = Number(raw?.quantity)
    const price = Number(raw?.price)
    const sku = String(raw?.sku ?? '').trim()
    if (!sku || !Number.isFinite(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0) {
      throw new InvoiceMappingError('Sipariş kalemi geçersiz')
    }
    grossItems += price * quantity
    lines.push({ description: productLabel(sku), quantity, unitPriceNet: net(price), vatRate: VAT_RATE, kind: 'product' })
  }

  const discount = Math.max(0, Number(o.discountApplied) || 0)
  const shipping = round2(o.totalAmount - (grossItems - discount))
  if (shipping > 0) lines.push({ description: 'Kargo', quantity: 1, unitPriceNet: net(shipping), vatRate: VAT_RATE, kind: 'shipping' })

  return {
    contact: {
      name: (o.customerName ?? '').trim() || `Perakende Müşteri (${o.orderNumber})`,
      email: (o.customerEmail ?? '').trim(),
      phone: (o.customerPhone ?? '').trim(),
      address: (o.customerAddress ?? '').trim(),
      taxNumber: RETAIL_TAX_NUMBER,
    },
    lines,
    invoiceDiscountNet: discount > 0 ? net(discount) : 0,
    description: `Sipariş ${o.orderNumber}`,
  }
}
