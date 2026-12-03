// mk sitesi kapıda ödeme siparişinin n8n 'cod_order' olay verisi (EUR). WhatsApp şablon
// değişkenleri satır sonu içeremez: *Inline alanlar tek satırdır.
export type CodOrderEventInput = {
  orderNumber: string
  totalAmount: number
  customerName?: string | null
  customerPhone?: string | null
  customerEmail?: string | null
  customerAddress?: string | null
  customerNote?: string | null
  items?: unknown
  locale?: string
}

const oneLine = (v: string) => v.replace(/\s*[\r\n]+\s*/g, ' ').trim()

export function codOrderEventData(o: CodOrderEventInput) {
  const items = Array.isArray(o.items) ? (o.items as { name?: unknown; sku?: unknown; quantity?: unknown; price?: unknown }[]) : []
  const itemsText = items
    .map((i) => `${Number(i.quantity) || 1} x ${String(i.name || i.sku || '')} — ${Number(i.price) || 0} EUR`)
    .join('\n')
  const note = String(o.customerNote ?? '').trim()
  const address = o.customerAddress ?? ''
  return {
    orderNumber: o.orderNumber,
    paymentMethod: 'cod' as const,
    paymentLabel: 'Плаќање при достава (кеш)',
    currency: 'EUR' as const,
    totalAmount: o.totalAmount,
    totalText: `${o.totalAmount} EUR`,
    customerName: o.customerName ?? '',
    customerPhone: o.customerPhone ?? '',
    customerEmail: o.customerEmail ?? '',
    customerAddress: address,
    customerAddressInline: oneLine(address),
    customerNote: note,
    customerNoteInline: oneLine(note),
    itemCount: items.reduce((n, i) => n + (Number(i.quantity) || 1), 0),
    itemsText,
    itemsInline: itemsText.split('\n').filter(Boolean).join('; '),
    locale: o.locale || 'mk',
  }
}
