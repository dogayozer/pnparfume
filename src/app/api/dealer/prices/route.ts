import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { getDealerDiscountPercent, getDealerShippingRules } from '@/lib/dealerPricing'
import { computeDealerPrice, DEALER_TIER_META, normalizeDealerTier } from '@/lib/dealerPrice'

// Bayi fiyatları sayfa HTML'ine hiç basılmıyor; sadece admin panelinden bayi
// statüsü verilmiş, geçerli oturum token'ı taşıyan müşteriye bu uçtan dönüyor.
export async function GET(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })

  const customer = await prisma.customer.findUnique({ where: { id: auth.id }, select: { is_dealer: true, dealer_tier: true } })
  if (!customer?.is_dealer) return NextResponse.json({ error: 'Bayi değil' }, { status: 403 })

  const dealerTier = normalizeDealerTier(customer.dealer_tier)
  const [percent, shippingRules, campaignRule, mediaRule, depositRule, products] = await Promise.all([
    getDealerDiscountPercent(dealerTier),
    getDealerShippingRules(),
    prisma.scenarioRule.findUnique({ where: { rule_key: 'DEALER_CAMPAIGNS' } }),
    prisma.scenarioRule.findUnique({ where: { rule_key: 'DEALER_MEDIA_KIT' } }),
    prisma.scenarioRule.findUnique({ where: { rule_key: 'DEALER_DEPOSITS_LEDGER' } }),
    prisma.product.findMany({
      where: { publish_status: { not: 'DRAFT' } },
      select: {
        sku: true,
        base_cost: true,
        dealer_price: true,
        marketplaceListings: { where: { platform: 'trendyol' }, select: { price: true } }
      }
    })
  ])

  let campaigns: any[] = []
  try {
    const parsed = campaignRule?.description ? JSON.parse(campaignRule.description) : []
    if (Array.isArray(parsed)) {
      campaigns = parsed.filter(
        (c: any) => c?.isActive && (c.targetTier === 'all' || c.targetTier === dealerTier)
      )
    }
  } catch {}

  let mediaItems: any[] = []
  try {
    const parsedMedia = mediaRule?.description ? JSON.parse(mediaRule.description) : []
    if (Array.isArray(parsedMedia)) {
      mediaItems = parsedMedia.filter(
        (m: any) => m?.isActive && (m.targetTier === 'all' || m.targetTier === dealerTier)
      )
    }
  } catch {}

  let depositEntries: any[] = []
  try {
    const parsedDeposits = depositRule?.description ? JSON.parse(depositRule.description) : []
    if (Array.isArray(parsedDeposits)) {
      depositEntries = parsedDeposits.filter((d: any) => d?.customerId === auth.id)
    }
  } catch {}

  const prices: Record<string, number> = {}
  for (const p of products) {
    const retail = p.marketplaceListings[0]?.price || p.base_cost
    if (!retail) continue
    prices[p.sku] = computeDealerPrice(retail, p.dealer_price, p.base_cost, percent)
  }

  return NextResponse.json({
    prices,
    discountPercent: percent,
    dealerTier,
    dealerTierLabel: DEALER_TIER_META[dealerTier].label,
    freeShippingMinQty: shippingRules.minQty,
    freeShippingMinAmount: shippingRules.minAmount,
    shippingCost: shippingRules.shippingCost,
    campaigns,
    mediaItems,
    depositEntries,
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
