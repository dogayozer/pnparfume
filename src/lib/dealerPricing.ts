import { prisma } from '@/lib/prisma'
import { DEALER_TIER_META, DealerTierKey, normalizeDealerTier } from '@/lib/dealerPrice'

export const DEFAULT_DEALER_DISCOUNT_PERCENT = 40
export const DEFAULT_DEALER_FREE_SHIPPING_MIN_QTY = 10
export const DEFAULT_DEALER_FREE_SHIPPING_MIN_AMOUNT = 4000

export async function getDealerShippingRules(): Promise<{ minQty: number; minAmount: number; shippingCost: number }> {
  const rules = await prisma.scenarioRule.findMany({
    where: {
      rule_key: {
        in: ['DEALER_FREE_SHIPPING_MIN_QTY', 'DEALER_FREE_SHIPPING_MIN_AMOUNT', 'SHIPPING_COST'],
      },
    },
  })
  const byKey = new Map(rules.filter(r => r.is_active).map(r => [r.rule_key, r.rule_value]))
  return {
    minQty: byKey.get('DEALER_FREE_SHIPPING_MIN_QTY') ?? DEFAULT_DEALER_FREE_SHIPPING_MIN_QTY,
    minAmount: byKey.get('DEALER_FREE_SHIPPING_MIN_AMOUNT') ?? DEFAULT_DEALER_FREE_SHIPPING_MIN_AMOUNT,
    shippingCost: byKey.get('SHIPPING_COST') ?? 120,
  }
}

export async function getAllDealerTierDiscounts(): Promise<Record<DealerTierKey, number>> {
  const keys = [
    DEALER_TIER_META.tier1_store.ruleKey,
    DEALER_TIER_META.tier2_digital.ruleKey,
    DEALER_TIER_META.tier3_sales_point.ruleKey,
    'DEALER_DISCOUNT_PERCENT',
  ]
  const rules = await prisma.scenarioRule.findMany({ where: { rule_key: { in: keys } } })
  const byKey = new Map(rules.map(r => [r.rule_key, r]))

  const legacyRule = byKey.get('DEALER_DISCOUNT_PERCENT')
  const t3Rule = byKey.get(DEALER_TIER_META.tier3_sales_point.ruleKey)
  const t2Rule = byKey.get(DEALER_TIER_META.tier2_digital.ruleKey)
  const t1Rule = byKey.get(DEALER_TIER_META.tier1_store.ruleKey)

  return {
    tier1_store: t1Rule && t1Rule.is_active ? t1Rule.rule_value : DEALER_TIER_META.tier1_store.defaultDiscount,
    tier2_digital: t2Rule && t2Rule.is_active ? t2Rule.rule_value : DEALER_TIER_META.tier2_digital.defaultDiscount,
    tier3_sales_point:
      t3Rule && t3Rule.is_active
        ? t3Rule.rule_value
        : legacyRule && legacyRule.is_active
          ? legacyRule.rule_value
          : DEALER_TIER_META.tier3_sales_point.defaultDiscount,
  }
}

export async function getDealerDiscountPercent(tier?: string | null): Promise<number> {
  const key = normalizeDealerTier(tier)
  const all = await getAllDealerTierDiscounts()
  return all[key]
}
