import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCartCostTotal } from '@/lib/cartCost'
import { computeDynamicShipping } from '@/lib/dynamicShipping'
import { FREE_SHIPPING_FOR_ALL } from '@/lib/shippingCampaign'
import { requireCustomer } from '@/lib/customerAuth'

// Sepet sayfasının okuyacağı, girişsiz/herkese açık uç — sadece kargo ücreti ve
// ücretsiz kargo barajını döner (admin panelinden "Senaryo Kuralları"nda ayarlanır).
// Önceden sepet sayfası bu değerleri sabit kodlanmış olarak (100 TL / 2000 TL)
// taşıyordu, admin panelindeki FREE_SHIPPING_LIMIT kuralı hiç okunmuyordu.
export async function GET() {
  try {
    const rules = await prisma.scenarioRule.findMany({
      where: { rule_key: { in: ['SHIPPING_COST', 'FREE_SHIPPING_LIMIT'] } }
    })
    const byKey = Object.fromEntries(rules.map(r => [r.rule_key, r.rule_value]))
    if (FREE_SHIPPING_FOR_ALL) {
      return NextResponse.json(
        { shippingCost: 0, freeShippingLimit: 0 },
        { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } }
      )
    }
    return NextResponse.json(
      {
        shippingCost: byKey.SHIPPING_COST ?? 120,
        freeShippingLimit: byKey.FREE_SHIPPING_LIMIT ?? 1000
      },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } }
    )
  } catch (error) {
    console.error('Shipping rules fetch error:', error)
    // Hata durumunda önceki sabit kodlanmış değerlere düş — sepet sayfası asla kırılmasın.
    return NextResponse.json(FREE_SHIPPING_FOR_ALL ? { shippingCost: 0, freeShippingLimit: 0 } : { shippingCost: 120, freeShippingLimit: 1000 })
  }
}

// Kâr marjı bazlı DİNAMİK kargo kararı — sabit bir TL barajı yerine, sepetin
// gerçek ürün maliyetini ve indirimler sonrası (kupon/çoklu ürün) kalan tutarı
// alıp, kargoyu işletme üstlense bile hedef minimum kâr marjının (Senaryo
// Kuralları → TARGET_PROFIT_MARGIN_PERCENT) korunup korunmadığını hesaplar.
// Korunuyorsa kargo ücretsiz, korunmuyorsa normal kargo ücreti uygulanır —
// hem "birikmiş kupon ile" hem sıradan alışverişlerde aynı kural işler.
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { cart, discountedSubtotal } = body

    if (!Array.isArray(cart) || cart.length === 0) {
      return NextResponse.json({ error: 'Sepet boş' }, { status: 400 })
    }

    const auth = requireCustomer(req)
    const customer = auth
      ? await prisma.customer.findUnique({ where: { id: auth.id }, select: { is_dealer: true } })
      : null
    const isDealer = !!customer?.is_dealer
    const totalQty = cart.reduce((sum: number, item: any) => sum + Math.max(1, Math.floor(Number(item?.quantity) || 1)), 0)

    const cartCostTotal = await getCartCostTotal(cart)
    const result = await computeDynamicShipping(cartCostTotal, Number(discountedSubtotal) || 0, { isDealer, totalQty })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Dynamic shipping compute error:', error)
    // Hata durumunda normal (indirimsiz) kargo ücretine düş — sepet asla kırılmasın.
    return NextResponse.json({ freeShippingEligible: FREE_SHIPPING_FOR_ALL, shippingFee: FREE_SHIPPING_FOR_ALL ? 0 : 120 })
  }
}
