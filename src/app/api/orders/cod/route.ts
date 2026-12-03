import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { priceCart, computeTotals } from '@/lib/checkoutPricing'
import { productLabel } from '@/lib/collections'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'
import { notifyN8n } from '@/lib/n8n'
import { codOrderEventData } from '@/lib/codOrderEvent'
import { parseCodCustomer, sanitizeCodCart } from '@/lib/codOrder'
import { sendAdminOrderEmail } from '@/lib/notifications/notificationEngine'
import { SITE } from '@/lib/siteMode'

// Makedonya sitesi: kapıda ödeme. Fiyatlar sunucuda veritabanından yeniden hesaplanır
// (istemci fiyatına güvenilmez); kargo dağıtımcıda elle belirlenir (0), kupon yok.

export async function POST(req: Request) {
  if (!(SITE.paymentMethods as string[]).includes('cod')) {
    return new Response(null, { status: 404 })
  }
  try {
    if (!checkRateLimit(`cod-order:${getClientIp(req)}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests.' }, { status: 429 })
    }

    const body = await req.json()
    if (body.website2) return NextResponse.json({ success: true })

    const parsed = parseCodCustomer(body.customer)
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
    const customer = parsed.customer
    const customerNote = String(body.note ?? '').trim().slice(0, 1000) || null

    const auth = requireCustomer(req)
    const authCustomer = auth
      ? await prisma.customer.findUnique({ where: { id: auth.id }, select: { id: true, is_dealer: true } })
      : null
    const isDealer = !!authCustomer?.is_dealer

    const safeCart = sanitizeCodCart(body.cart)
    if (!safeCart) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 })
    const priced = await priceCart(safeCart, isDealer)
    if ('error' in priced) {
      if (priced.error.code === 'EMPTY_CART') {
        return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 })
      }
      return NextResponse.json(
        { code: 'UNAVAILABLE_ITEM', error: `Item "${priced.error.sku}" is no longer available.` },
        { status: 400 }
      )
    }

    const { subtotal, multiItemDiscount } = computeTotals(priced.lines, isDealer)
    const totalAmount = subtotal - multiItemDiscount

    if (body.totalAmount !== undefined && Math.abs(Number(body.totalAmount) - totalAmount) > 1) {
      return NextResponse.json(
        {
          code: 'PRICE_CHANGED',
          error: 'Prices have been updated. Please review your cart.',
          prices: Object.fromEntries(priced.lines.map((l) => [l.sku, l.retailPrice])),
          totalAmount,
        },
        { status: 409 }
      )
    }

    const cart = priced.lines.map((l) => ({
      sku: l.sku, name: l.name, price: l.unitPrice, quantity: l.quantity,
      size: l.size, selectedScents: l.selectedScents, imageUrl: l.imageUrl,
    }))
    const orderNumber = 'PNM' + Date.now() + Math.floor(Math.random() * 1000)

    const order = await prisma.order.create({
      data: {
        orderNumber,
        totalAmount,
        discountApplied: multiItemDiscount,
        status: 'pending',
        paymentMethod: 'cod',
        customerNote,
        paymentNote: 'Kapıda ödeme (Makedonya); kargo dağıtımcı tarafından elle ayarlanır.',
        items: cart,
        customerName: customer.name,
        customerEmail: customer.email || '',
        customerPhone: customer.phone,
        customerAddress: [customer.address, customer.postalCode, customer.city].filter(Boolean).join('\n'),
        customerId: authCustomer?.id || null,
        orderItems: {
          create: cart.map((i) => ({
            sku: String(i.sku),
            name: i.name || productLabel(i.sku),
            price: Number(i.price) || 0,
            quantity: Number(i.quantity) || 1,
            size: i.size || '50ml',
          })),
        },
      },
      select: { id: true },
    })

    try {
      await sendAdminOrderEmail({ orderNumber, totalAmount, customerName: customer.name, customerEmail: customer.email, customerPhone: customer.phone, customerAddress: customer.address + ', ' + customer.city, items: cart })
    } catch (e) {
      console.error('COD admin e-posta hatası:', e)
    }
    await notifyN8n('cod_order', {
      ...codOrderEventData({
        orderNumber, totalAmount, customerName: customer.name, customerPhone: customer.phone,
        customerEmail: customer.email, customerAddress: [customer.address, customer.postalCode, customer.city].filter(Boolean).join('\n'),
        customerNote, items: cart, locale: ['mk', 'sq', 'en'].includes(String(body.locale)) ? String(body.locale) : 'mk',
      }),
      city: customer.city,
    }, 'order')

    return NextResponse.json({ success: true, orderId: order.id, orderNumber, totalAmount })
  } catch (error) {
    console.error('Kapıda ödeme sipariş hatası:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again later.' }, { status: 500 })
  }
}
