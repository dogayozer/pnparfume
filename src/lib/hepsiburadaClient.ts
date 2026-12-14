import type { OrderUpsertData, TrendyolStoreCreds } from '@/lib/trendyolClient'

// Hepsiburada Merchant OMS API — sipariş/paketlerini OKUR ve MarketplaceOrder formatına dönüştürür.
// Böylece aynı 10x10cm etiket şablonu ve Paraşüt taslak fatura akışı Hepsiburada için de doğrudan çalışır.

const HB_BASE = 'https://oms-external.hepsiburada.com'

export class HepsiburadaError extends Error {}

type HbItem = {
  sku?: string
  merchantSku?: string
  name?: string
  productName?: string
  quantity?: number
  price?: { amount?: number; currency?: string } | number
  totalPrice?: { amount?: number; currency?: string } | number
  vatRate?: number
  vat?: number
  hbDiscount?: { totalPrice?: { amount?: number } }
}

type HbAddress = {
  name?: string
  address?: string
  city?: string
  town?: string
  district?: string
  postalCode?: string
  phoneNumber?: string
  taxNumber?: string
  taxOffice?: string
  companyName?: string
  identityNumber?: string
}

export type HbPackage = {
  id?: string
  packageNumber?: string
  orderNumber?: string
  orderDate?: string
  status?: string
  cargoCompany?: string
  barcode?: string
  trackingInfoCode?: string
  customerName?: string
  recipientName?: string
  email?: string
  totalPrice?: { amount?: number } | number
  shippingAddress?: HbAddress
  invoiceAddress?: HbAddress
  items?: HbItem[]
}

const str = (v: unknown): string | null => (v === undefined || v === null || v === '' ? null : String(v))

function numAmount(v: { amount?: number } | number | undefined): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (v && typeof v === 'object' && typeof v.amount === 'number') return Number.isFinite(v.amount) ? v.amount : 0
  return 0
}

function mapHbStatus(s?: string): string {
  const low = (s || '').toLowerCase()
  if (low.includes('cancel') || low.includes('unpacked')) return 'Cancelled'
  if (low.includes('deliver')) return 'Delivered'
  if (low.includes('ship') || low.includes('transit')) return 'Shipped'
  if (low.includes('pick') || low.includes('pack') || low.includes('invoiced') || low.includes('ready')) return 'Picking'
  return 'Created'
}

export async function fetchHepsiburadaPackages(
  store: TrendyolStoreCreds,
  range: { start: Date; end: Date },
  deps?: { fetch?: typeof fetch },
): Promise<HbPackage[]> {
  const f = deps?.fetch ?? fetch
  const auth = 'Basic ' + Buffer.from(`${store.apiKey}:${store.apiSecret}`).toString('base64')
  const headers = {
    Authorization: auth,
    'User-Agent': `${store.sellerId} - SelfIntegration`,
    Accept: 'application/json',
  }

  const fmtDate = (d: Date) => d.toISOString().slice(0, 19)
  const q = new URLSearchParams({
    begindate: fmtDate(range.start),
    enddate: fmtDate(range.end),
    offset: '0',
    limit: '50',
  })

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    // Önce tarih aralıklı orders/merchantid/{id} dene; 404/400 ise packages/merchantid/{id} (açık paketler) fallback
    let res = await f(`${HB_BASE}/orders/merchantid/${encodeURIComponent(store.sellerId)}?${q.toString()}`, {
      headers,
      signal: ctrl.signal,
    })
    if (res.status === 404) {
      res = await f(`${HB_BASE}/packages/merchantid/${encodeURIComponent(store.sellerId)}?offset=0&limit=50`, {
        headers,
        signal: ctrl.signal,
      })
    }
    if (!res.ok) throw new HepsiburadaError(`Hepsiburada isteği başarısız (${res.status})`)
    const body = (await res.json()) as { items?: HbPackage[]; content?: HbPackage[] } | HbPackage[]
    if (Array.isArray(body)) return body
    if (Array.isArray(body?.items)) return body.items
    if (Array.isArray(body?.content)) return body.content
    return []
  } catch (e) {
    if (e instanceof HepsiburadaError) throw e
    throw new HepsiburadaError("Hepsiburada'ya ulaşılamadı")
  } finally {
    clearTimeout(timer)
  }
}

export function hbPackageToOrderData(p: HbPackage): OrderUpsertData {
  const pkgId = str(p.packageNumber || p.id || p.orderNumber) || `hb_${Date.now()}`
  const ship = p.shippingAddress ?? {}
  const inv = p.invoiceAddress ?? {}
  const name = str(p.recipientName || p.customerName || ship.name || inv.name)
  const items = Array.isArray(p.items) ? p.items : []
  const lines = items.map((it) => {
    const qty = Number(it.quantity) || 1
    const unit = numAmount(it.price)
    const tot = numAmount(it.totalPrice) || unit * qty
    return {
      productName: str(it.productName || it.name || it.merchantSku || it.sku) || 'Ürün',
      barcode: str(it.merchantSku || it.sku) || '',
      quantity: qty,
      amount: tot,
      lineUnitPrice: unit || (qty > 0 ? tot / qty : 0),
      lineGrossAmount: tot,
      lineTotalDiscount: numAmount(it.hbDiscount?.totalPrice),
      vatRate: Number(it.vatRate ?? it.vat ?? 20) || 20,
    }
  })

  const totalFromLines = lines.reduce((s, l) => s + l.amount, 0)
  const totalPrice = numAmount(p.totalPrice) || totalFromLines
  const taxNo = str(inv.taxNumber || ship.taxNumber)

  return {
    trendyolOrderId: `hb_${pkgId}`,
    orderNumber: str(p.orderNumber || p.packageNumber),
    orderDate: p.orderDate ? new Date(p.orderDate) : new Date(),
    status: mapHbStatus(p.status),
    packageStatus: str(p.status) || 'Created',
    totalPrice,
    shipmentTrackingNo: str(p.trackingInfoCode || p.barcode),
    cargoProviderName: str(p.cargoCompany) || 'HepsiJET',
    customerName: name,
    customerCity: str(ship.city || inv.city),
    customerEmail: str(p.email),
    customerPhone: str(ship.phoneNumber || inv.phoneNumber),
    shipmentAddress: {
      fullAddress: str(ship.address),
      district: str(ship.district || ship.town),
      city: str(ship.city),
      postalCode: str(ship.postalCode),
    },
    lines,
    invoiceInfo: {
      identityNumber: str(inv.identityNumber || ship.identityNumber),
      taxNumber: taxNo,
      taxOffice: str(inv.taxOffice),
      company: str(inv.companyName),
      fullName: str(inv.name || name),
      address: {
        fullAddress: str(inv.address || ship.address),
        city: str(inv.city || ship.city),
        district: str(inv.district || inv.town || ship.district || ship.town),
      },
    },
    isCommercial: Boolean(taxNo && inv.companyName),
  }
}
