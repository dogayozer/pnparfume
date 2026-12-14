export type CostCustomItem = {
  id: string
  name: string
  currency: 'USD' | 'TL'
  amount: number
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
}

export type LaborSettings = {
  personelSayisi: number
  maas: number
  elektrik: number
  diger: number
  aylikUretimAdedi: number
}

export type CostCalculatorPayload = {
  rateMode?: 'auto' | 'manual'
  manualUsdKuru?: number
  labor: LaborSettings
  collections: CostCollection[]
}
