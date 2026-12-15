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
  costKdvOrani?: number
  costOtvOrani?: number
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

export type FasonQuoteItem = {
  id: string
  name: string
  currency: 'USD' | 'TL'
  amount: number
  note?: string
}

export type FasonQuote = {
  id: string
  title: string
  customerName: string
  contactPerson?: string
  customerPhone?: string
  customerEmail?: string
  customerNote?: string
  templateName?: string
  quantity: number
  minOrderQuantity?: number
  dailyCapacity?: number
  prepDays?: number
  usdKuru: number
  esansOrani: number
  esansKgFiyati: number
  ml: number
  alkolLtFiyati: number
  koliFiyati: number
  laborPerUnitTL: number
  items: FasonQuoteItem[]
  unitCostTL: number
  unitOfferPriceTL: number
  totalOfferPriceTL: number
  unitProfitTL: number
  totalProfitTL: number
  includeVat?: boolean
  vatRate?: number
  createdBy: string
  updatedBy?: string
  createdAt: string
  updatedAt: string
}
