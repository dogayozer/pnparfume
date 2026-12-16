import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCartCostTotal } from '@/lib/cartCost'
import { requireCustomer } from '@/lib/customerAuth'
import { productLabel } from '@/lib/collections'
import { priceCart, evaluateCoupon, isValidFriendOrder, computeTotals, computeShippingFee } from '@/lib/checkoutPricing'
import { getTransferAccounts } from '@/lib/bankAccounts'
import { sendTransferOrderMails } from '@/lib/transferMail'
import { notifyOrderN8n } from '@/lib/orderN8n'
import { cartDiscounts } from '@/lib/pricingConstants'
import { orderViewCookie } from '@/lib/orderSummary'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { customer, cart: clientCart, totalAmount: clientTotal, couponCode, friendOrderCode, userId, referralCode } = body

    // Banka havalesi (Türkiye): aynı fiyat/kupon/kargo hesabı, ama PayTR oturumu açılmaz;
    // sipariş "awaiting_transfer" olur, stok düşmez, admin ödemeyi görünce "Ödeme Alındı" yapar.
    const isTransfer = body.paymentMethod === 'bank_transfer'
    const customerNote = String(body.note ?? '').trim().slice(0, 1000) || null
    const locale: 'tr' | 'en' | 'ar' = ['tr', 'en', 'ar'].includes(body.locale) ? body.locale : 'tr'

    const merchant_id = process.env.PAYTR_MERCHANT_ID
    const merchant_key = process.env.PAYTR_MERCHANT_KEY
    const merchant_salt = process.env.PAYTR_MERCHANT_SALT

    if (isTransfer) {
      const c = customer || {}
      if (!String(c.name || '').trim() || !String(c.phone || '').trim() || !String(c.address || '').trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email || '').trim())) {
        return NextResponse.json({ error: 'Lütfen ad soyad, telefon, e-posta ve adres alanlarını eksiksiz doldurun.' }, { status: 400 })
      }
    }

    if (!isTransfer && (!merchant_id || !merchant_key || !merchant_salt)) {
      console.error("PayTR credentials missing in .env")
      return NextResponse.json({ error: "Ödeme altyapısı yapılandırma hatası" }, { status: 500 })
    }

    // 🔴 SUNUCU TARAFI FİYATLANDIRMA: önceden sepet fiyatları ve toplam tutar olduğu
    // gibi tarayıcıdan alınıp PayTR'a gönderiliyordu (tek kontrol "maliyetin altında mı"
    // idi). Artık her kalem veritabanından yeniden fiyatlanıyor, indirim/kupon/kargo
    // burada hesaplanıyor ve ödeme bu tutarla başlatılıyor.
    const auth = requireCustomer(req)
    const authCustomer = auth
      ? await prisma.customer.findUnique({ where: { id: auth.id }, select: { id: true, is_dealer: true, dealer_tier: true } })
      : null
    const isDealer = !!authCustomer?.is_dealer

    const priced = await priceCart(clientCart, isDealer, authCustomer?.dealer_tier)
    if ('error' in priced) {
      if (priced.error.code === 'EMPTY_CART') {
        return NextResponse.json({ error: 'Sepetiniz boş.' }, { status: 400 })
      }
      return NextResponse.json({
        code: 'UNAVAILABLE_ITEM',
        sku: priced.error.sku,
        error: `Sepetinizdeki "${priced.error.sku}" artık satışta değil. Lütfen sepetten kaldırıp tekrar deneyin.`
      }, { status: 409 })
    }
    const lines = priced.lines
    const { subtotal } = computeTotals(lines, isDealer)

    // Kupon + otomatik "2. ürün %50": sepet sayfasıyla aynı hesap (cartDiscounts). 'bogo' kuponu otomatik %50'nin yerine geçer.
    let appliedCoupon: { type: string; value: number; couponId: string; minOrderAmount?: number | null } | null = null
    if (couponCode) {
      const coupon = await evaluateCoupon(String(couponCode), subtotal)
      if (!coupon.ok) {
        return NextResponse.json({ code: 'INVALID_COUPON', error: 'Kuponunuz artık geçerli değil. Kupon kaldırıldı, lütfen tutarı kontrol edip tekrar deneyin.' }, { status: 409 })
      }
      appliedCoupon = { type: coupon.type, value: coupon.value, couponId: coupon.couponId, minOrderAmount: coupon.minOrderAmount }
    }
    const discounts = cartDiscounts({
      lines: lines.map((l) => ({ price: l.unitPrice, quantity: l.quantity })),
      isDealer,
      coupon: appliedCoupon,
    })
    const multiItemDiscount = discounts.multiItemDiscount
    const couponDiscount = discounts.couponDiscount
    const appliedCouponId = appliedCoupon && discounts.couponApplies ? appliedCoupon.couponId : null

    const friendOrderValid = friendOrderCode ? await isValidFriendOrder(String(friendOrderCode)) : false
    if (friendOrderCode && !friendOrderValid) {
      return NextResponse.json({ code: 'INVALID_FRIEND_ORDER', error: 'Girdiğiniz arkadaş sipariş kodu bulunamadı, kargo ücreti eklendi. Lütfen tutarı kontrol edip tekrar deneyin.' }, { status: 409 })
    }

    const discountApplied = multiItemDiscount + couponDiscount
    const totalQty = lines.reduce((sum, l) => sum + l.quantity, 0)
    const shippingFee = await computeShippingFee(subtotal - discountApplied, friendOrderValid, { isDealer, totalQty })
    const totalAmount = subtotal - discountApplied + shippingFee

    // Tarayıcının gösterdiği tutarla sunucunun hesapladığı tutar farklıysa ödeme
    // başlatılmaz; güncel perakende fiyatlar döndürülür, sepet bunlarla güncellenir.
    if (Math.abs(Number(clientTotal) - totalAmount) > 1) {
      return NextResponse.json({
        code: 'PRICE_CHANGED',
        error: `Sepetinizdeki fiyatlar güncellendi. Yeni toplam: ${totalAmount} TL. Lütfen kontrol edip tekrar ödeme yapın.`,
        prices: Object.fromEntries(lines.map(l => [l.sku, l.retailPrice])),
        totalAmount
      }, { status: 409 })
    }

    const cart = lines.map(l => ({
      sku: l.sku, name: l.name, price: l.unitPrice, quantity: l.quantity,
      size: l.size, selectedScents: l.selectedScents, imageUrl: l.imageUrl
    }))

    // 🔴 KUPON SONRASI MİNİMUM MALİYET SINIRI: sepetteki ürünlerin gerçek toplam
    // maliyetinin (base_cost) altına düşen bir tutarla sipariş oluşturulamaz.
    try {
      const totalCost = await getCartCostTotal(cart)
      const marginRule = await prisma.scenarioRule.findUnique({ where: { rule_key: 'MIN_PROFIT_MARGIN_PERCENT' } })
      const marginPercent = marginRule && marginRule.is_active ? marginRule.rule_value : 0
      const minAllowedTotal = totalCost * (1 + marginPercent / 100)

      if (totalCost > 0 && totalAmount < minAllowedTotal) {
        return NextResponse.json({
          error: 'Bu kupon/indirim kombinasyonu bu sepette uygulanamıyor. Lütfen farklı bir kupon deneyin veya sepetinizi güncelleyin.'
        }, { status: 400 })
      }
    } catch (costCheckErr) {
      console.error('Min cost floor check error (allowing order to proceed):', costCheckErr)
    }

    // 🔴 Dynamic Affiliate Commission Rate from ScenarioRule
    let commissionRate = 0.15
    try {
      const commRule = await prisma.scenarioRule.findUnique({
        where: { rule_key: 'AFFILIATE_COMMISSION_RATE' }
      })
      if (commRule && commRule.is_active && commRule.rule_value > 0) {
        commissionRate = commRule.rule_value > 1 ? commRule.rule_value / 100 : commRule.rule_value
      }
    } catch {}

    // Check referral / ambassador code
    let referrerId: string | null = null
    let affiliateEarned = 0
    let b2bSamplesEarned = 0
    const cleanRef = referralCode ? referralCode.trim().toUpperCase() : null

    if (cleanRef) {
      const referrer = await prisma.customer.findFirst({
        where: {
          OR: [
            { referral_code: cleanRef },
            { referral_code: referralCode.trim() }
          ]
        }
      })
      if (referrer && referrer.id !== (authCustomer?.id || userId || null)) {
        referrerId = referrer.id
        affiliateEarned = Math.round((totalAmount || 0) * commissionRate)
        if (referrer.partner_type === 'b2b_sampler') {
          b2bSamplesEarned = 1
        }
      }
    }

    // Generate Order ID
    const merchant_oid = 'PN' + Date.now() + Math.floor(Math.random() * 1000)
    
    // PayTR expects kuruş (multiply by 100)
    const payment_amount = Math.round(totalAmount * 100) 

    // Save to Database with explicit OrderItem records
    const orderItemsData = Array.isArray(cart) ? cart.map((item: any) => ({
      sku: (item.sku || item.id || '').toString(),
      name: item.name || productLabel(item.sku),
      price: Number(item.price) || 0,
      quantity: Number(item.quantity) || 1,
      size: item.size || '50ml'
    })) : []

    const newOrder = await prisma.order.create({
      data: {
        orderNumber: merchant_oid,
        totalAmount: totalAmount,
        discountApplied,
        couponId: appliedCouponId,
        status: isTransfer ? 'awaiting_transfer' : 'pending',
        paymentMethod: isTransfer ? 'bank_transfer' : 'card',
        customerNote,
        items: cart,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        customerAddress: customer.address,
        customerId: authCustomer?.id || userId || null,
        referrerId: referrerId,
        referralCode: cleanRef,
        affiliateEarned: affiliateEarned,
        b2bSamplesEarned: b2bSamplesEarned,
        combinedWithOrderId: friendOrderCode || null,
        shippingCostDiscount: shippingFee === 0 && !friendOrderCode ? 100 : 0,
        orderItems: {
          create: orderItemsData
        }
      }
    })

    if (isTransfer) {
      const accounts = await getTransferAccounts('tr')
      try {
        await sendTransferOrderMails({
          kind: 'tr',
          orderNumber: merchant_oid,
          locale,
          totalAmount,
          accounts,
          customer: { name: customer.name, email: customer.email, phone: customer.phone, address: customer.address },
          note: customerNote,
          itemsText: cart.map((i: any) => `${i.quantity} x ${productLabel(i.sku)} — ${i.price} TL`).join('<br>'),
        })
      } catch (mailErr) {
        console.error('Havale siparişi e-postası gönderilemedi:', mailErr)
      }
      await notifyOrderN8n('order_awaiting_transfer', {
        orderNumber: merchant_oid,
        totalAmount,
        paymentMethod: 'bank_transfer',
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        customerAddress: customer.address,
        customerNote,
        items: cart,
      })
      const res = NextResponse.json({ transfer: true, orderNumber: merchant_oid, totalAmount, accounts })
      res.cookies.set(orderViewCookie(newOrder.id))
      return res
    }

    if (!merchant_id || !merchant_key || !merchant_salt) {
      return NextResponse.json({ error: 'Ödeme altyapısı yapılandırma hatası' }, { status: 500 })
    }

    let user_ip = req.headers.get('x-forwarded-for') || '1.1.1.1'
    if (user_ip.includes(',')) {
      user_ip = user_ip.split(',')[0].trim()
    }
    const email = customer.email
    const user_name = customer.name
    const user_address = customer.address
    const user_phone = customer.phone

    // Format basket for PayTR: Array of [ItemName, ItemPrice (String), ItemQuantity]
    const paytrBasket = cart.map((item: any) => [
      `${productLabel(item.sku)} - ${item.name}`,
      item.price.toString(),
      item.quantity
    ])
    
    // Use proper JSON stringify and base64 encoding
    const user_basket = Buffer.from(JSON.stringify(paytrBasket)).toString('base64')
    
    const debug_on = '1' // Enable debug mode for initial integration
    const no_installment = '0' // 0 allows installments, 1 disables them
    const max_installment = '12'
    const currency = 'TL'
    const test_mode = '0' // 1 for test transactions, 0 for real transactions

    // Create Hash String - MUST BE EXACT STRINGS
    const hash_str = merchant_id + user_ip + merchant_oid + email + payment_amount.toString() + user_basket + no_installment + max_installment + currency + test_mode
    
    // Generate Token (Data = hash_str + merchant_salt, Key = merchant_key)
    const paytr_token = crypto.createHmac('sha256', merchant_key).update(hash_str + merchant_salt).digest('base64')

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://pnparfume.com'

    const formData = new URLSearchParams()
    formData.append('merchant_id', merchant_id)
    formData.append('user_ip', user_ip)
    formData.append('merchant_oid', merchant_oid)
    formData.append('email', email)
    formData.append('payment_amount', payment_amount.toString())
    formData.append('paytr_token', paytr_token)
    formData.append('user_basket', user_basket)
    formData.append('debug_on', debug_on)
    formData.append('no_installment', no_installment)
    formData.append('max_installment', max_installment)
    formData.append('user_name', user_name)
    formData.append('user_address', user_address)
    formData.append('user_phone', user_phone)
    formData.append('merchant_ok_url', `${siteUrl}/basarili`)
    formData.append('merchant_fail_url', `${siteUrl}/basarisiz`)
    formData.append('timeout_limit', '30')
    formData.append('currency', currency)
    formData.append('test_mode', test_mode)

    const response = await fetch('https://www.paytr.com/odeme/api/get-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData
    })

    const resultText = await response.text()
    
    try {
      const result = JSON.parse(resultText)
      if (result.status === 'success') {
        await prisma.order.update({
          where: { orderNumber: merchant_oid },
          data: { paytrToken: result.token }
        })
        
        const res = NextResponse.json({ token: result.token })
        res.cookies.set(orderViewCookie(newOrder.id))
        return res
      } else {
        console.error("PayTR Token Error:", result.reason)
        await prisma.order.update({
          where: { orderNumber: merchant_oid },
          data: { paymentNote: `PayTR ödeme oturumu açılamadı: ${result.reason}` }
        }).catch(() => {})
        return NextResponse.json({ error: result.reason }, { status: 400 })
      }
    } catch (parseError) {
      console.error("PayTR response parse error:", resultText)
      return NextResponse.json({ error: 'PayTR API Invalid Response' }, { status: 500 })
    }
    
  } catch (err: any) {
    console.error("Checkout token generation error:", err)
    return NextResponse.json({ error: 'Sunucu hatası: ' + err.message + ' | Stack: ' + err.stack }, { status: 500 })
  }
}
