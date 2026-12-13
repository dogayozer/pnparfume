import { code128Svg } from '@/lib/code128'

// Termal yazıcı için 100x100 mm (10x10 cm) özel koordinatlı adres etiketi (tarayıcıdan yazdırılır).
// Barkod kargo takip numarasını Code128 ile kodlar. Müşteri verisi HTML olarak kaçışlanır.

export type LabelOrder = {
  orderNumber: string | null
  cargoProviderName: string | null
  shipmentTrackingNo: string | null
  customerName: string | null
  customerPhone: string | null
  shipmentAddress: unknown
  lines: unknown
  platform?: string | null
  storeName?: string | null
}

export type LabelOptions = {
  showItems?: boolean
}

const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

function barcodeOrNull(tracking: string): string | null {
  try {
    return code128Svg(tracking, { moduleWidth: 1.6, height: 48 })
  } catch {
    return null // ASCII dışı/boş: barkod çizilmez, numara metin olarak yazılır
  }
}

function marketplaceLogoHtml(platform: string, storeName?: string | null): string {
  const p = platform.trim().toLowerCase()
  const labels: Record<string, string> = {
    trendyol: 'trendyol',
    hepsiburada: 'hepsiburada',
    ikas: 'ikas',
    amazon: 'amazon',
    n11: 'n11',
  }
  const title = labels[p] || p.toUpperCase()
  const sub = storeName ? esc(storeName) : 'Pazaryeri Siparişi'
  return `<div class="mk-mp-badge">${esc(title)}</div><div class="mk-sub">${sub}</div>`
}

export function buildLabelHtml(o: LabelOrder, opts?: LabelOptions): string {
  const showItems = opts?.showItems !== false
  const a = (o.shipmentAddress ?? {}) as { fullAddress?: string; district?: string; city?: string; postalCode?: string }
  const lines = Array.isArray(o.lines) ? (o.lines as { productName?: unknown; barcode?: unknown; quantity?: unknown }[]) : []
  const items = lines.map((l) => `${esc(Number(l.quantity) || 1)}× ${esc(l.productName || l.barcode || '')}`).join(' · ')
  const tracking = (o.shipmentTrackingNo ?? '').trim()
  const svg = tracking ? barcodeOrNull(tracking) : null
  const barcodeBlock = tracking
    ? `${svg ?? ''}<div class="trk">${esc(tracking)}</div>`
    : '<div class="trk muted">Takip no henüz yok</div>'
  const place = [a.district, a.city].filter(Boolean).join(' / ')
  const addrParts = [a.fullAddress, [place, a.postalCode].filter(Boolean).join(' '), o.customerPhone ? `TEL: ${o.customerPhone}` : ''].filter(Boolean)

  const leftHeader = o.platform
    ? marketplaceLogoHtml(o.platform, o.storeName)
    : `<div class="mk-brand">PN Parfüm</div><div class="mk-sub">Pien Kozmetik · Silivri / İstanbul</div>`

  const itemsBlock = showItems
    ? `<div class="el items-box"><div class="items-lbl">Paket İçeriği</div>${items || '-'}</div>`
    : ''

  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Kargo etiketi ${esc(o.orderNumber ?? '')}</title>
<style>
  @page { size: 100mm 100mm; margin: 0 }
  * { box-sizing: border-box }
  body { margin: 0; width: 100mm; height: 100mm; position: relative; font-family: Arial, Helvetica, sans-serif; color: #000; overflow: hidden }
  .el { position: absolute; overflow: hidden }
  .mk-logo { left: 4.25mm; top: 5mm; width: 42.5mm; height: 13.75mm; display: flex; flex-direction: column; justify-content: center; border-bottom: 0.4mm solid #000 }
  .mk-brand { font-size: 13pt; font-weight: 800; letter-spacing: 1pt; line-height: 1.1; text-transform: uppercase }
  .mk-mp-badge { display: inline-block; align-self: flex-start; background: #000; color: #fff; font-size: 12pt; font-weight: 900; letter-spacing: 0.6pt; padding: 1mm 2.5mm; border-radius: 1mm; line-height: 1.05 }
  .mk-sub { font-size: 6.5pt; letter-spacing: .3pt; color: #222; margin-top: 0.8mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
  .cargo-logo { left: 53.25mm; top: 5mm; width: 42.5mm; height: 13.75mm; display: flex; align-items: center; justify-content: flex-end; border-bottom: 0.4mm solid #000 }
  .cargo-box { border: 0.5mm solid #000; padding: 1mm 2mm; font-size: 8.5pt; font-weight: 800; text-transform: uppercase; max-width: 100%; text-align: center; line-height: 1.15 }
  .order-no { left: 4.25mm; top: 20.5mm; width: 91.5mm; height: 5mm; font-size: 11pt; font-weight: 700; display: flex; align-items: center }
  .barcode-box { left: 3mm; top: 26.5mm; width: 94mm; height: 18.5mm; display: flex; flex-direction: column; align-items: flex-start; justify-content: center }
  .barcode-box svg { display: block; max-width: 70mm; height: 13mm }
  .trk { font-family: 'Courier New', monospace; font-size: 10pt; font-weight: 700; margin-top: 0.5mm; letter-spacing: .5pt }
  .muted { color: #555; font-family: Arial, Helvetica, sans-serif; font-size: 9pt }
  .cust-name { left: 4.25mm; top: 46mm; width: 91.5mm; height: 6.5mm; font-size: 12pt; font-weight: 700; text-transform: uppercase; border-top: 0.3mm solid #000; padding-top: 1.2mm; white-space: nowrap; text-overflow: ellipsis }
  .ship-addr { left: 4.25mm; top: 52.8mm; width: 91.5mm; height: ${showItems ? '17mm' : '35mm'}; font-size: ${showItems ? '9.5pt' : '11pt'}; font-weight: 700; text-transform: uppercase; line-height: 1.25 }
  .items-box { left: 4mm; top: 71.5mm; width: 92mm; height: 20mm; border: 0.35mm solid #000; padding: 1.5mm 2mm; font-size: 7.5pt; line-height: 1.25 }
  .items-lbl { font-size: 6.5pt; font-weight: 700; text-transform: uppercase; margin-bottom: 0.5mm }
  .footer-note { left: 4mm; bottom: 2mm; width: 92mm; height: 4.5mm; font-size: 6.5pt; color: #333; display: flex; justify-content: space-between; align-items: center }
</style></head>
<body>
  <div class="el mk-logo">${leftHeader}</div>
  <div class="el cargo-logo"><div class="cargo-box">${esc(o.cargoProviderName || 'KARGO')}</div></div>
  <div class="el order-no">SİPARİŞ NO: ${esc(o.orderNumber || '-')}</div>
  <div class="el barcode-box">${barcodeBlock}</div>
  <div class="el cust-name">${esc(o.customerName || '-')}</div>
  <div class="el ship-addr">${addrParts.map(esc).join('<br>')}</div>
  ${itemsBlock}
  <div class="el footer-note"><span>pnparfume.com</span><span>Özenle Paketlenmiştir</span></div>
</body></html>`
}
