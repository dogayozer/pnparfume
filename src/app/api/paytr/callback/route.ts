import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendOrderCreatedNotification, sendAdminOrderEmail } from '@/lib/notifications/notificationEngine'
import { notifyOrderN8n } from '@/lib/orderN8n'
import { consumeCoupon } from '@/lib/couponUse'
import { createParasutDraftInvoice } from '@/lib/parasutDraftInvoice'
import { DISCOVERY_BOX_PRICE, DISCOVERY_BOX_SKU, DISCOVERY_COUPON_MIN_ORDER } from '@/lib/pricingConstants'

export async function POST(req: Request) {
  try {
    // PayTR sends data as application/x-www-form-urlencoded
    const formData = await req.formData()
    
    const merchant_oid = formData.get('merchant_oid') as string
    const status = formData.get('status') as string
    const total_amount = formData.get('total_amount') as string
    const hash = formData.get('hash') as string
    const failed_reason_msg = formData.get('failed_reason_msg') as string

    const merchant_key = process.env.PAYTR_MERCHANT_KEY
    const merchant_salt = process.env.PAYTR_MERCHANT_SALT

    if (!merchant_key || !merchant_salt) {
      console.error("PayTR configuration missing in callback")
      return new NextResponse('OK') 
    }

    // Verify hash — PayTR bildirim imzası: HMAC-SHA256(merchant_oid + merchant_salt + status + total_amount, merchant_key).
    // (Token isteğinin aksine salt'ı ikinci kez eklemiyoruz; önceden eklendiği için her gerçek ödeme
    // "Hash Mismatch" ile reddediliyor ve sipariş 'pending' kalıyordu.)
    const hash_str = merchant_oid + merchant_salt + status + total_amount
    const calculated_hash = crypto.createHmac('sha256', merchant_key).update(hash_str).digest('base64')

    const hashOk = typeof hash === 'string' &&
      hash.length === calculated_hash.length &&
      crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(calculated_hash))

    if (!hashOk) {
      console.error(`PayTR Callback Hash Mismatch for order ${merchant_oid}`)
      // "OK" dönmüyoruz: PayTR bildirimi tekrar dener, hata PayTR panelinde de görünür.
      return new NextResponse('PAYTR notification failed: bad hash', { status: 400 })
    }

    // Find order
    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: merchant_oid },
      include: { orderItems: true }
    })

    if (!existingOrder) {
      console.error(`Order not found: ${merchant_oid}`)
      return new NextResponse('OK')
    }

    // 🔴 1. IDEMPOTENCY CHECK: If already processed, return OK immediately (Prevent duplicate SMS & Commissions)
    if (existingOrder.status === 'paid' || existingOrder.status === 'shipped' || existingOrder.status === 'delivered') {
      console.log(`Order ${merchant_oid} already paid/processed (Idempotent callback ignore).`)
      return new NextResponse('OK', { status: 200 })
    }

    if (status === 'success') {
      // 🔴 2. ATOMIC STOCK REDUCTION & ORDER STATUS UPDATE IN A TRANSACTION
      await prisma.$transaction(async (tx) => {
        // Update order status
        await tx.order.update({
          where: { orderNumber: merchant_oid },
          data: { status: 'paid', paymentNote: null }
        })

        // Decrement stock for items
        const rawItems = (existingOrder.items as any[]) || []
        for (const item of rawItems) {
          const sku = (item.sku || item.id || '').toString().trim()
          const quantity = Number(item.quantity) || 1

          if (sku) {
            await tx.marketplaceListing.updateMany({
              where: {
                productId: sku,
                stock: { gte: quantity }
              },
              data: {
                stock: { decrement: quantity }
              }
            })
          }
        }
      })

      console.log(`Order ${merchant_oid} marked as paid and stock decremented.`)

      // Kupon ödeme onaylanınca "kullanıldı" sayılır (önceden hiç düşmüyordu: tek kullanımlık kuponlar sınırsız kullanılabiliyordu).
      if (existingOrder.couponId) {
        try {
          const ok = await consumeCoupon(existingOrder.couponId)
          if (!ok) console.error(`Coupon ${existingOrder.couponId} limit dolu; sipariş ${merchant_oid} yine de geçerli.`)
        } catch (couponErr) {
          console.error('Coupon consume error in PayTR callback:', couponErr)
        }
      }

      // Trigger Automated SMS / WhatsApp Notification (Only once!)
      try {
        await sendOrderCreatedNotification({
          orderNumber: merchant_oid,
          customerName: existingOrder.customerName || 'Değerli Müşterimiz',
          phone: existingOrder.customerPhone,
          customerId: existingOrder.customerId,
          totalAmount: existingOrder.totalAmount
        })
      } catch (notifErr) {
        console.error('Notification dispatch error in PayTR callback:', notifErr)
      }

      // "Al Kazan" — kayıtlı bir müşteriyse, tamamlanan her siparişte sonraki
      // alışverişi için otomatik bir ödül kuponu tanımlanır (mevcut kupon
      // sistemiyle aynı desen: tek kullanımlık, süreli). Misafir siparişlerinde
      // (customerId yok) kupon oluşturulmuyor — ulaşabilecekleri bir hesap yok.
      // NOT: %10 / 30 gün varsayılan bir değerdir, işletme kararınıza göre
      // src/app/api/paytr/callback/route.ts içinde kolayca değiştirilebilir.
      if (existingOrder.customerId) {
        try {
          const orderItems = Array.isArray(existingOrder.items) ? (existingOrder.items as any[]) : []
          const hasDiscoveryBox = orderItems.some(
            (i) => String(i?.sku || i?.id || '').trim() === DISCOVERY_BOX_SKU
          )
          if (hasDiscoveryBox) {
            const discoveryCode = 'KESIF' + Math.random().toString(36).substring(2, 7).toUpperCase()
            await prisma.coupon.create({
              data: {
                code: discoveryCode,
                discount_type: 'fixed',
                value: DISCOVERY_BOX_PRICE,
                min_order_amount: DISCOVERY_COUPON_MIN_ORDER,
                ownerId: existingOrder.customerId,
                source: 'discovery_cashback',
                is_active: true,
                usage_limit: 1,
                expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
              }
            })
          } else {
            const rewardCode = 'PNAL' + Math.random().toString(36).substring(2, 7).toUpperCase()
            await prisma.coupon.create({
              data: {
                code: rewardCode,
                discount_type: 'percentage',
                value: 10,
                ownerId: existingOrder.customerId,
                source: 'purchase_reward',
                is_active: true,
                usage_limit: 1,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
              }
            })
          }
        } catch (rewardErr) {
          console.error('Purchase reward coupon error in PayTR callback:', rewardErr)
        }
      }

      // Muhasebe WhatsApp bildirimi için n8n'e olay (hata siparişi etkilemez; notifyN8n hatayı yutar).
      await notifyOrderN8n('order_paid', {
        orderNumber: merchant_oid,
        totalAmount: existingOrder.totalAmount,
        paymentMethod: 'card',
        customerName: existingOrder.customerName,
        customerPhone: existingOrder.customerPhone,
        customerEmail: existingOrder.customerEmail,
        customerAddress: existingOrder.customerAddress,
        customerNote: existingOrder.customerNote,
        items: existingOrder.items,
      })

      // Paraşüt'te TASLAK fatura (muhasebe onaylayıp keser). Asla throw etmez; hata siparişi etkilemez.
      try {
        await createParasutDraftInvoice(existingOrder.id)
      } catch (invoiceErr) {
        console.error('Parasut draft invoice error in PayTR callback:', invoiceErr)
      }

      // Muhasebeye "yeni siparişiniz var" e-postası — ayrı bir try/catch'te, bu
      // başarısız olsa bile siparişin kendisi ve müşteri SMS'i asla etkilenmesin.
      try {
        await sendAdminOrderEmail({
          orderNumber: merchant_oid,
          totalAmount: existingOrder.totalAmount,
          customerName: existingOrder.customerName,
          customerEmail: existingOrder.customerEmail,
          customerPhone: existingOrder.customerPhone,
          customerAddress: existingOrder.customerAddress,
          items: existingOrder.items
        })
      } catch (emailErr) {
        console.error('Admin order email dispatch error in PayTR callback:', emailErr)
      }

    } else {
      await prisma.order.update({
        where: { orderNumber: merchant_oid },
        data: { status: 'failed', paymentNote: `Ödeme başarısız: ${failed_reason_msg || 'neden bildirilmedi'}` }
      })
      console.error(`Order ${merchant_oid} payment failed: ${failed_reason_msg}`)
    }

    return new NextResponse('OK', { status: 200 })
  } catch (err) {
    console.error("PayTR Callback Error:", err)
    return new NextResponse('OK', { status: 200 })
  }
}
