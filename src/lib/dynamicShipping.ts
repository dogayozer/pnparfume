import { prisma } from '@/lib/prisma'
import { FREE_SHIPPING_FOR_ALL } from '@/lib/shippingCampaign'
import { DEFAULT_DEALER_FREE_SHIPPING_MIN_AMOUNT, DEFAULT_DEALER_FREE_SHIPPING_MIN_QTY } from '@/lib/dealerPricing'

// Kargo kuralı: sabit, tanıtılabilir bir TL barajı — Senaryo Kuralları →
// FREE_SHIPPING_LIMIT ve SHIPPING_COST üzerinden yönetilir (admin panelinden
// değiştirilebilir). Bayilerde ise DEALER_FREE_SHIPPING_MIN_QTY (varsayılan 10 adet)
// VEYA DEALER_FREE_SHIPPING_MIN_AMOUNT (varsayılan 4.000 TL) baremleri geçerlidir.
export async function computeDynamicShipping(
  cartCostTotal: number,
  discountedSubtotal: number,
  opts?: { isDealer?: boolean; totalQty?: number }
) {
  if (FREE_SHIPPING_FOR_ALL) {
    return { freeShippingEligible: true, shippingFee: 0, shippingFeeIfCharged: 0, freeShippingLimit: 0 }
  }
  const rules = await prisma.scenarioRule.findMany({
    where: {
      rule_key: {
        in: ['FREE_SHIPPING_LIMIT', 'SHIPPING_COST', 'DEALER_FREE_SHIPPING_MIN_QTY', 'DEALER_FREE_SHIPPING_MIN_AMOUNT']
      }
    }
  })
  const byKey = Object.fromEntries(rules.filter(r => r.is_active).map(r => [r.rule_key, r.rule_value]))

  const shippingFeeIfCharged = byKey.SHIPPING_COST ?? 120

  if (opts?.isDealer) {
    const dealerMinQty = byKey.DEALER_FREE_SHIPPING_MIN_QTY ?? DEFAULT_DEALER_FREE_SHIPPING_MIN_QTY
    const dealerMinAmount = byKey.DEALER_FREE_SHIPPING_MIN_AMOUNT ?? DEFAULT_DEALER_FREE_SHIPPING_MIN_AMOUNT
    const qty = opts.totalQty ?? 0
    const freeShippingEligible = qty >= dealerMinQty || discountedSubtotal >= dealerMinAmount
    return {
      freeShippingEligible,
      shippingFee: freeShippingEligible ? 0 : shippingFeeIfCharged,
      shippingFeeIfCharged,
      freeShippingLimit: dealerMinAmount,
      dealerMinQty,
    }
  }

  const freeShippingLimit = byKey.FREE_SHIPPING_LIMIT ?? 1000
  const freeShippingEligible = discountedSubtotal >= freeShippingLimit

  return {
    freeShippingEligible,
    shippingFee: freeShippingEligible ? 0 : shippingFeeIfCharged,
    shippingFeeIfCharged,
    freeShippingLimit
  }
}
