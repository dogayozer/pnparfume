// Sipariş onayı sayfası (/basarili). Adres/telefon içerdiği için sipariş numarasıyla açılmaz:
// siparişi oluşturan tarayıcıya imzalı, HttpOnly çerez verilir (adreste jeton yok → analitiğe sızmaz).
import { signToken, verifyToken } from './sessionAuth'
import { productLabel } from './collections'

export const ORDER_VIEW_COOKIE = 'pn_order'
const TTL_SECONDS = 24 * 60 * 60

export function signOrderView(orderId: string): string {
  return signToken({ type: 'order-view', id: orderId }, TTL_SECONDS * 1000)
}

export function readOrderView(req: Request): string | null {
  const token = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${ORDER_VIEW_COOKIE}=([^;]+)`))?.[1]
  const payload = verifyToken<{ type: string; id: string }>(token)
  return payload?.type === 'order-view' ? payload.id : null
}

export const orderViewCookie = (orderId: string) => ({
  name: ORDER_VIEW_COOKIE,
  value: signOrderView(orderId),
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/orders/summary',
  maxAge: TTL_SECONDS,
})

type StoredOrder = {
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
}

export function buildOrderSummary(order: StoredOrder) {
  const items = (Array.isArray(order.items) ? order.items : []).map((i: any) => {
    const quantity = Number(i.quantity) || 1
    return {
      label: productLabel(String(i.sku)),
      name: String(i.name || ''),
      quantity,
      lineTotal: (Number(i.price) || 0) * quantity,
      size: i.size ? String(i.size) : null,
      imageUrl: i.imageUrl ? String(i.imageUrl) : null,
    }
  })
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
  const discount = order.discountApplied || 0
  // Yurt dışı havalesinde kargo ücreti sonradan bildirilir.
  const shipping = order.paymentMethod === 'bank_transfer_intl'
    ? null
    : Math.max(0, Math.round((order.totalAmount - subtotal + discount) * 100) / 100)

  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    firstName: (order.customerName || '').trim().split(/\s+/)[0] || '',
    name: order.customerName || '',
    email: order.customerEmail || '',
    phone: order.customerPhone || '',
    address: order.customerAddress || '',
    items,
    subtotal,
    discount,
    shipping,
    total: order.totalAmount,
  }
}

export type OrderSummary = ReturnType<typeof buildOrderSummary>
