// Trendyol Seller API v2 — sipariş paketlerini OKUR (yazma/durum değiştirme yok).
// NOT: Alan adları resmî dokümana göre yazıldı (developers.trendyol.com, getShipmentPackages); canlıda gerçek veriyle doğrulanır.

const BASE = 'https://apigw.trendyol.com'
const PAGE_SIZE = 200
const MAX_PAGES = 10

export class TrendyolError extends Error {}

export type TrendyolStoreCreds = { sellerId: string; apiKey: string; apiSecret: string }

type TrendyolAddress = {
  fullName?: string
  fullAddress?: string
  address1?: string
  city?: string
  district?: string
  neighborhood?: string
  postalCode?: string
  phone?: string
  company?: string
  taxNumber?: string
  taxOffice?: string
}

export type TrendyolLine = {
  lineId?: number | string
  barcode?: string
  stockCode?: string
  productName?: string
  quantity?: number
  lineUnitPrice?: number
  lineGrossAmount?: number
  lineTotalDiscount?: number
  vatRate?: number
}

export type TrendyolPackage = {
  shipmentPackageId: number | string
  orderNumber?: string
  orderDate?: number
  status?: string
  cargoTrackingNumber?: number | string
  cargoProviderName?: string
  customerFirstName?: string
  customerLastName?: string
  customerEmail?: string
  commercial?: boolean
  identityNumber?: string | number
  taxNumber?: string | number
  packageTotalPrice?: number
  shipmentAddress?: TrendyolAddress
  invoiceAddress?: TrendyolAddress
  lines?: TrendyolLine[]
}

export type TrendyolDeps = { fetch: typeof fetch }

export async function fetchTrendyolPackages(
  store: TrendyolStoreCreds,
  range: { start: Date; end: Date },
  deps?: Partial<TrendyolDeps>,
): Promise<TrendyolPackage[]> {
  const f = deps?.fetch ?? fetch
  const auth = 'Basic ' + Buffer.from(`${store.apiKey}:${store.apiSecret}`).toString('base64')
  const out: TrendyolPackage[] = []

  for (let page = 0; page < MAX_PAGES; page++) {
    const q = new URLSearchParams({
      startDate: String(range.start.getTime()),
      endDate: String(range.end.getTime()),
      page: String(page),
      size: String(PAGE_SIZE),
      orderByField: 'PackageLastModifiedDate',
      orderByDirection: 'DESC',
    })
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 20_000)
    let body: { totalPages?: number; content?: TrendyolPackage[] }
    try {
      const res = await f(`${BASE}/integration/order/sellers/${encodeURIComponent(store.sellerId)}/v2/orders?${q.toString()}`, {
        headers: { Authorization: auth, 'User-Agent': `${store.sellerId} - SelfIntegration`, Accept: 'application/json' },
        signal: ctrl.signal,
      })
      // Hata gövdesi okunmaz/yazılmaz: anahtar/sır sızmasın.
      if (!res.ok) throw new TrendyolError(`Trendyol isteği başarısız (${res.status})`)
      body = (await res.json()) as typeof body
    } catch (e) {
      if (e instanceof TrendyolError) throw e
      throw new TrendyolError("Trendyol'a ulaşılamadı")
    } finally {
      clearTimeout(timer)
    }
    const content = Array.isArray(body.content) ? body.content : []
    out.push(...content)
    const totalPages = Number(body.totalPages) || 0
    if (content.length === 0 || page + 1 >= totalPages) break
  }
  return out
}

export type OrderUpsertData = {
  trendyolOrderId: string
  orderNumber: string | null
  orderDate: Date | null
  status: string
  packageStatus: string | null
  totalPrice: number
  shipmentTrackingNo: string | null
  cargoProviderName: string | null
  customerName: string | null
  customerCity: string | null
  customerEmail: string | null
  customerPhone: string | null
  shipmentAddress: unknown
  lines: unknown
  invoiceInfo: unknown
  isCommercial: boolean
}

const str = (v: unknown): string | null => (v === undefined || v === null || v === '' ? null : String(v))

// Paket → MarketplaceOrder alanları (saf). Anahtar: paket kimliği (bir siparişin birden çok paketi çakışmasın).
export function packageToOrderData(p: TrendyolPackage): OrderUpsertData {
  const name = [p.customerFirstName, p.customerLastName].filter(Boolean).join(' ').trim() || p.shipmentAddress?.fullName || null
  return {
    trendyolOrderId: String(p.shipmentPackageId),
    orderNumber: str(p.orderNumber),
    orderDate: typeof p.orderDate === 'number' ? new Date(p.orderDate) : null,
    status: p.status || 'Created',
    packageStatus: str(p.status),
    totalPrice: Number(p.packageTotalPrice) || 0,
    shipmentTrackingNo: str(p.cargoTrackingNumber),
    cargoProviderName: str(p.cargoProviderName),
    customerName: name,
    customerCity: str(p.shipmentAddress?.city),
    customerEmail: str(p.customerEmail),
    customerPhone: str(p.shipmentAddress?.phone),
    shipmentAddress: p.shipmentAddress ?? null,
    lines: p.lines ?? null,
    // Faturayı Trendyol'daki gerçek alıcı bilgisine göre kesmek için: TC, vergi no/dairesi, firma unvanı, fatura adresi.
    invoiceInfo: {
      identityNumber: str(p.identityNumber),
      taxNumber: str(p.taxNumber ?? p.invoiceAddress?.taxNumber),
      taxOffice: str(p.invoiceAddress?.taxOffice),
      company: str(p.invoiceAddress?.company),
      fullName: str(p.invoiceAddress?.fullName),
      address: { fullAddress: str(p.invoiceAddress?.fullAddress), city: str(p.invoiceAddress?.city), district: str(p.invoiceAddress?.district) },
    },
    isCommercial: !!p.commercial,
  }
}

// Trendyol paket durumunu günceller (örn. Created → Picking / "İşleme Al").
export async function updateTrendyolPackageStatus(
  store: TrendyolStoreCreds,
  packageId: string,
  lines: unknown,
  status: 'Picking' | 'Invoiced',
  deps?: Partial<TrendyolDeps>,
): Promise<void> {
  const f = deps?.fetch ?? fetch
  const auth = 'Basic ' + Buffer.from(`${store.apiKey}:${store.apiSecret}`).toString('base64')
  const pkgLines = Array.isArray(lines)
    ? (lines as { lineId?: number | string; quantity?: number }[])
        .filter((l) => l.lineId !== undefined && l.lineId !== null)
        .map((l) => ({ lineId: Number(l.lineId) || l.lineId, quantity: Number(l.quantity) || 1 }))
    : []

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    const res = await f(
      `${BASE}/integration/order/sellers/${encodeURIComponent(store.sellerId)}/shipment-packages/${encodeURIComponent(packageId)}`,
      {
        method: 'PUT',
        headers: {
          Authorization: auth,
          'User-Agent': `${store.sellerId} - SelfIntegration`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ lines: pkgLines, params: {}, status }),
        signal: ctrl.signal,
      },
    )
    if (!res.ok) throw new TrendyolError(`Trendyol durum güncelleme başarısız (${res.status})`)
  } catch (e) {
    if (e instanceof TrendyolError) throw e
    throw new TrendyolError("Trendyol'a ulaşılamadı")
  } finally {
    clearTimeout(timer)
  }
}
