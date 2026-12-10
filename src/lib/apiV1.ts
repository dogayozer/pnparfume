// /api/v1 yanıt biçimleri (saf). Marka güvenliği: ürün adı her zaman PN kodudur, original_name verilmez.
import { getCollectionBySku, productBrand, productLabel } from './collections'
import { toSecureImageUrl } from './bottleOptions'

type Line = { sku?: unknown; quantity?: unknown; price?: unknown; size?: unknown }

export type ApiOrderRow = {
  orderNumber: string
  status: string
  paymentMethod: string | null
  totalAmount: number
  discountApplied: number
  customerName: string | null
  customerEmail: string | null
  customerPhone: string | null
  customerAddress: string | null
  items: unknown
  orderItems: Line[]
  cargoCompany: string | null
  trackingCode: string | null
  parasutStatus: string | null
  parasutInvoiceNo: string | null
  createdAt: Date
  updatedAt: Date
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function toApiOrder(o: ApiOrderRow) {
  const raw: Line[] = o.orderItems.length ? o.orderItems : Array.isArray(o.items) ? (o.items as Line[]) : []
  const items = raw.map((l) => {
    const sku = String(l.sku ?? '')
    return { sku, name: productLabel(sku), quantity: Number(l.quantity) || 0, unitPrice: Number(l.price) || 0, size: l.size ? String(l.size) : null }
  })
  const gross = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: o.paymentMethod,
    currency: 'TRY',
    vatIncluded: true,
    totalAmount: o.totalAmount,
    discountApplied: o.discountApplied,
    shippingCost: Math.max(0, round2(o.totalAmount - (gross - o.discountApplied))),
    customer: { name: o.customerName, email: o.customerEmail, phone: o.customerPhone, address: o.customerAddress },
    items,
    cargo: { company: o.cargoCompany, trackingCode: o.trackingCode },
    // Çift faturayı önlemek için: sitenin Paraşüt'e gönderdiği siparişler burada görünür.
    parasut: { status: o.parasutStatus, invoiceNo: o.parasutInvoiceNo },
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  }
}

export type ApiProductRow = {
  sku: string
  barcode: string | null
  gender: string
  publish_status: string
  updatedAt: Date
  base_cost: number
  top_notes: string
  heart_notes: string
  base_notes: string
  fragrance_family: string[]
  marketplaceListings: { price: number; marketPrice: number | null; stock: number; images: string[]; description: string | null }[]
}

// Pazaryeri ilanı için hacim/tür. Intense ve Luxury sabit; PN, Pien ve Creative 50 ml EDP (sahip kararı).
function volumeAndType(sku: string): { volumeMl: number; type: 'EDP' | 'EXTRAIT' } {
  const slug = getCollectionBySku(sku)?.slug
  if (slug === 'pien-intense') return { volumeMl: 60, type: 'EDP' }
  if (slug === 'pien-luxury') return { volumeMl: 100, type: 'EXTRAIT' }
  return { volumeMl: 50, type: 'EDP' }
}

// Pazaryeri kategorisi: tüm koleksiyonlar parfüm; cinsiyet tanımsızsa kategori uydurulmaz.
const CATEGORIES: Record<string, { category: string; categorySlug: string }> = {
  Erkek: { category: 'Erkek Parfüm', categorySlug: 'erkek-parfum' },
  Kadın: { category: 'Kadın Parfüm', categorySlug: 'kadin-parfum' },
  Unisex: { category: 'Unisex Parfüm', categorySlug: 'unisex-parfum' },
}

// Sitedeki ürün sayfasıyla aynı kaynak: Trendyol kaydı, yoksa taban fiyat.
export function toApiProduct(p: ApiProductRow, origin: string) {
  const l = p.marketplaceListings[0]
  return {
    sku: p.sku,
    name: productLabel(p.sku),
    brand: productBrand(p.sku),
    ...volumeAndType(p.sku),
    barcode: p.barcode,
    gender: p.gender,
    ...(CATEGORIES[p.gender] ?? { category: null, categorySlug: null }),
    families: p.fragrance_family,
    fragranceFamily: p.fragrance_family[0] ?? null,
    notes: { top: p.top_notes, heart: p.heart_notes, base: p.base_notes },
    description: l?.description || null,
    price: l?.price || p.base_cost || null,
    listPrice: l?.marketPrice ?? null,
    currency: 'TRY',
    stock: l?.stock ?? null,
    inStock: p.publish_status !== 'OUT_OF_STOCK',
    images: (l?.images ?? []).map((url) => new URL(toSecureImageUrl(url), origin).href),
    status: p.publish_status,
    updatedAt: p.updatedAt,
  }
}

export function pageParams(q: URLSearchParams) {
  const int = (v: string | null, fallback: number) => Math.max(1, Math.trunc(Number(v)) || fallback)
  return { page: int(q.get('page'), 1), pageSize: Math.min(100, int(q.get('pageSize'), 50)) }
}

export function orderWhere(q: URLSearchParams): { error: string } | { where: { status?: string; updatedAt?: { gte: Date } } } {
  const where: { status?: string; updatedAt?: { gte: Date } } = {}
  const status = q.get('status')
  if (status) where.status = status
  const since = q.get('updatedSince')
  if (since) {
    const date = new Date(since)
    if (Number.isNaN(date.getTime())) return { error: 'updatedSince ISO tarih olmalı' }
    where.updatedAt = { gte: date }
  }
  return { where }
}
