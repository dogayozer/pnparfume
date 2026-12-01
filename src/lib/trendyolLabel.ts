import { code128Svg } from '@/lib/code128'

// Termal yazıcı için 10x15 cm adres etiketi (tarayıcıdan yazdırılır). Kargo firmasının resmî etiketinin yerini tutmaz;
// barkod yalnız Trendyol'un verdiği kargo takip numarasını kodlar. Müşteri verisi HTML olarak kaçışlanır.

export type LabelOrder = {
  orderNumber: string | null
  cargoProviderName: string | null
  shipmentTrackingNo: string | null
  customerName: string | null
  customerPhone: string | null
  shipmentAddress: unknown
  lines: unknown
}

const SENDER = ['PN Parfüm / Pien Kozmetik', 'Yeni Sanayi Sit. E-Blok 9. Cad. No:8', 'Silivri / İstanbul']

const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

function barcodeOrNull(tracking: string): string | null {
  try {
    return code128Svg(tracking, { moduleWidth: 2, height: 70 })
  } catch {
    return null // ASCII dışı/boş: barkod çizilmez, numara metin olarak yazılır
  }
}

export function buildLabelHtml(o: LabelOrder): string {
  const a = (o.shipmentAddress ?? {}) as { fullAddress?: string; district?: string; city?: string; postalCode?: string }
  const lines = Array.isArray(o.lines) ? (o.lines as { productName?: unknown; barcode?: unknown; quantity?: unknown }[]) : []
  const items = lines.map((l) => `${esc(Number(l.quantity) || 1)}× ${esc(l.productName || l.barcode || '')}`).join(' · ')
  const tracking = (o.shipmentTrackingNo ?? '').trim()
  const svg = tracking ? barcodeOrNull(tracking) : null
  const barcodeBlock = tracking
    ? `${svg ?? ''}<div class="trk">${esc(tracking)}</div>`
    : '<div class="trk muted">Takip no henüz yok</div>'
  const place = [a.district, a.city].filter(Boolean).join(' / ')

  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Kargo etiketi ${esc(o.orderNumber ?? '')}</title>
<style>
  @page { size: 100mm 150mm; margin: 0 }
  * { box-sizing: border-box }
  body { margin: 0; width: 100mm; height: 150mm; padding: 5mm; font-family: Arial, Helvetica, sans-serif; color: #000; display: flex; flex-direction: column; gap: 3mm }
  .box { border: 0.4mm solid #000; padding: 2.5mm }
  .lbl { font-size: 7pt; text-transform: uppercase; letter-spacing: .5pt; margin-bottom: 1mm }
  .name { font-size: 14pt; font-weight: 700 }
  .addr { font-size: 11pt; line-height: 1.25 }
  .small { font-size: 8pt; line-height: 1.25 }
  .trk { font-family: 'Courier New', monospace; font-size: 12pt; text-align: center; margin-top: 1mm }
  .muted { color: #555 }
  svg { display: block; margin: 0 auto; max-width: 100% }
  .meta { display: flex; justify-content: space-between; font-size: 9pt }
</style></head>
<body>
  <div class="box small"><div class="lbl">Gönderen</div>${SENDER.map(esc).join('<br>')}</div>
  <div class="box" style="flex:1">
    <div class="lbl">Alıcı</div>
    <div class="name">${esc(o.customerName || '')}</div>
    <div class="addr">${esc(a.fullAddress || '')}<br>${esc(place)} ${esc(a.postalCode || '')}</div>
    <div class="addr">${o.customerPhone ? 'Tel: ' + esc(o.customerPhone) : ''}</div>
  </div>
  <div class="box">
    <div class="meta"><span>Sipariş: <b>${esc(o.orderNumber || '-')}</b></span><span>${esc(o.cargoProviderName || '')}</span></div>
    ${barcodeBlock}
  </div>
  <div class="box small"><div class="lbl">İçerik</div>${items || '-'}</div>
</body></html>`
}
