// Veritabanına bağımlı olmayan saf hesap — hem sunucu (bayi fiyat ucu) hem
// admin paneli (önizleme) aynı formülü kullansın diye ayrı dosyada.
// Elle girilmiş bayi fiyatı varsa o, yoksa güncel satış fiyatından iskonto;
// sonuç hiçbir zaman ürün maliyetinin (base_cost) altına inmez.

export type DealerTierKey = 'tier1_store' | 'tier2_digital' | 'tier3_sales_point'

export interface DealerCampaign {
  id: string
  title: string
  targetTier: 'all' | DealerTierKey
  minQty?: number | null
  minAmountTL?: number | null
  extraDiscountPct?: number | null
  description?: string
  isActive: boolean
  createdAt: string
}

export type DealerMediaCategory = 'bulletin' | 'campaign' | 'ad_tool'

export interface DealerMediaItem {
  id: string
  category: DealerMediaCategory
  title: string
  description?: string
  fileUrl: string
  fileType?: string
  targetTier: 'all' | DealerTierKey
  isActive: boolean
  createdAt: string
}

export type DealerLedgerType = 'deposit_in' | 'overcharge_refund' | 'deposit_deduct'
export type DealerLedgerStatus = 'active' | 'pending_refund' | 'refunded' | 'settled'

export interface DealerDepositEntry {
  id: string
  customerId: string
  customerName?: string
  customerEmail?: string
  type: DealerLedgerType
  amountTL: number
  status: DealerLedgerStatus
  description?: string
  createdBy?: string
  createdAt: string
}

export function summarizeDealerDeposits(entries: DealerDepositEntry[]) {
  let activeDeposit = 0
  let pendingRefund = 0
  let totalRefunded = 0
  for (const e of entries) {
    const amt = Number(e.amountTL) || 0
    if (e.type === 'deposit_in' && e.status === 'active') activeDeposit += amt
    else if (e.type === 'deposit_deduct' && e.status !== 'refunded') activeDeposit -= amt
    else if (e.type === 'overcharge_refund' && e.status === 'pending_refund') pendingRefund += amt
    else if (e.type === 'overcharge_refund' && e.status === 'active') activeDeposit += amt
    else if (e.status === 'refunded') totalRefunded += amt
  }
  return {
    activeDeposit: Math.max(0, activeDeposit),
    pendingRefund,
    totalRefunded,
  }
}

export const DEFAULT_DEALER_TIER: DealerTierKey = 'tier3_sales_point'

export const DEALER_TIER_META: Record<DealerTierKey, { label: string; shortLabel: string; defaultDiscount: number; ruleKey: string }> = {
  tier1_store: { label: '1. Sınıf Mağaza', shortLabel: '1. Sınıf Mağaza', defaultDiscount: 50, ruleKey: 'DEALER_DISCOUNT_TIER1' },
  tier2_digital: { label: '2. Sınıf Dijital Bayi', shortLabel: '2. Sınıf Dijital Bayi', defaultDiscount: 45, ruleKey: 'DEALER_DISCOUNT_TIER2' },
  tier3_sales_point: { label: '3. Sınıf Satış Noktası', shortLabel: '3. Sınıf Satış Noktası', defaultDiscount: 40, ruleKey: 'DEALER_DISCOUNT_TIER3' },
}

export function normalizeDealerTier(tier?: string | null): DealerTierKey {
  if (tier === 'tier1_store' || tier === 'tier2_digital' || tier === 'tier3_sales_point') return tier
  return DEFAULT_DEALER_TIER
}

export function computeDealerPrice(retailPrice: number, override: number | null | undefined, baseCost: number, discountPercent: number): number {
  const raw = override && override > 0 ? override : Math.round(retailPrice * (1 - discountPercent / 100))
  return Math.max(raw, Math.ceil(baseCost))
}
