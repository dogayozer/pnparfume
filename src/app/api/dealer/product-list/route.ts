import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireCustomer } from '@/lib/customerAuth'
import { getDealerDiscountPercent } from '@/lib/dealerPricing'
import { computeDealerPrice, normalizeDealerTier } from '@/lib/dealerPrice'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const auth = requireCustomer(req)
  if (!auth) return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 })

  const customer = await prisma.customer.findUnique({
    where: { id: auth.id },
    select: { is_dealer: true, dealer_tier: true },
  })
  if (!customer?.is_dealer) {
    return NextResponse.json({ error: 'Bu listeye yalnızca onaylı bayiler erişebilir' }, { status: 403 })
  }

  const tier = normalizeDealerTier(customer.dealer_tier)
  const discountPercent = await getDealerDiscountPercent(tier)

  const products = await prisma.product.findMany({
    where: { publish_status: { not: 'DRAFT' } },
    orderBy: { sku: 'asc' },
    select: {
      sku: true,
      original_name: true,
      seo_name: true,
      gender: true,
      fragrance_family: true,
      top_notes: true,
      heart_notes: true,
      base_notes: true,
      mood_tag: true,
      occasion_tag: true,
      season_tag: true,
      time_of_day_tag: true,
      longevity_score: true,
      sillage_score: true,
      base_cost: true,
      dealer_price: true,
      publish_status: true,
      marketplaceListings: {
        where: { platform: 'trendyol' },
        select: { price: true },
      },
    },
  })

  const list = products.map((p) => {
    const retailPrice = p.marketplaceListings[0]?.price || p.base_cost || 0
    const dealerPrice = retailPrice > 0
      ? computeDealerPrice(retailPrice, p.dealer_price, p.base_cost, discountPercent)
      : 0
    return {
      sku: p.sku,
      originalName: p.original_name || '-',
      seoName: p.seo_name || p.sku,
      gender: p.gender || '-',
      families: Array.isArray(p.fragrance_family) ? p.fragrance_family : [],
      topNotes: p.top_notes || '',
      heartNotes: p.heart_notes || '',
      baseNotes: p.base_notes || '',
      moodTag: p.mood_tag || '',
      occasionTag: p.occasion_tag || '',
      seasonTag: p.season_tag || '',
      timeOfDayTag: p.time_of_day_tag || '',
      longevityScore: p.longevity_score || 0,
      sillageScore: p.sillage_score || 0,
      retailPrice,
      dealerPrice,
      inStock: p.publish_status !== 'OUT_OF_STOCK',
    }
  })

  return NextResponse.json({ products: list, discountPercent }, { headers: { 'Cache-Control': 'private, no-store' } })
}
