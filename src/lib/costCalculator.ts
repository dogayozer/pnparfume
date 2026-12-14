export type CostCustomItem = {
  id: string
  name: string
  currency: 'USD' | 'TL'
  amount: number
}

export type FixedExpenseItem = {
  id: string
  name: string
  amountTL: number
  note?: string
}

export type MarketingChannel = {
  id: string
  name: string         // ör. "Perakende (Web/E-Ticaret)", "Bayi Fiyatı", "Toptan Satış"
  priceTL: number      // Satış fiyatı (TL)
  commissionPct: number // Komisyon / İskonto (%)
  shippingTL: number   // Kargo / Lojistik gideri (TL)
  includeVat: boolean  // KDV (%20) düşülsün mü?
  includeOtv: boolean  // ÖTV (%20 maliyet üzerinden) düşülsün mü?
  note?: string
}

export type CostCollection = {
  id: string
  name: string
  esansOrani: number
  esansKgFiyati: number
  ml: number
  alkolLtFiyati: number
  koliFiyati: number
  usdKuru: number
  satisFiyati: number
  komisyonOrani: number
  kdvOrani: number
  otvOrani: number
  kargoGideri: number
  items: CostCustomItem[]
  channels?: MarketingChannel[]
}

export type LaborSettings = {
  personelSayisi: number
  maas: number
  elektrik: number
  diger: number
  aylikUretimAdedi: number
  extraExpenses?: FixedExpenseItem[]
}

export type CostCalculatorPayload = {
  rateMode?: 'auto' | 'manual'
  manualUsdKuru?: number
  labor: LaborSettings
  collections: CostCollection[]
}
