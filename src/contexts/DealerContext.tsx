'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { DealerCampaign, DealerDepositEntry, DealerMediaItem } from '@/lib/dealerPrice'

export interface DealerTerms {
  discountPercent: number
  dealerTier: string
  dealerTierLabel: string
  freeShippingMinQty: number
  freeShippingMinAmount: number
  shippingCost: number
  campaigns: DealerCampaign[]
  mediaItems: DealerMediaItem[]
  depositEntries: DealerDepositEntry[]
}

interface DealerState {
  isDealer: boolean
  dealerPrices: Record<string, number>
  dealerTerms: DealerTerms | null
}

const DealerContext = createContext<DealerState>({ isDealer: false, dealerPrices: {}, dealerTerms: null })

// Bayi statüsü localStorage'daki kullanıcı nesnesine değil, sunucuya sorularak
// belirleniyor — admin statüyü verdiği/geri aldığı anda bir sonraki sayfa
// yüklemesinde geçerli olur, istemci tarafında taklit edilemez.
export function DealerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DealerState>({ isDealer: false, dealerPrices: {}, dealerTerms: null })

  useEffect(() => {
    const token = localStorage.getItem('pn_session')
    if (!token) return
    fetch('/api/dealer/prices', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.prices) {
          setState({
            isDealer: true,
            dealerPrices: data.prices,
            dealerTerms: {
              discountPercent: Number(data.discountPercent ?? 40),
              dealerTier: String(data.dealerTier || 'tier3_sales_point'),
              dealerTierLabel: String(data.dealerTierLabel || '3. Sınıf Satış Noktası'),
              freeShippingMinQty: Number(data.freeShippingMinQty ?? 10),
              freeShippingMinAmount: Number(data.freeShippingMinAmount ?? 4000),
              shippingCost: Number(data.shippingCost ?? 120),
              campaigns: Array.isArray(data.campaigns) ? data.campaigns : [],
              mediaItems: Array.isArray(data.mediaItems) ? data.mediaItems : [],
              depositEntries: Array.isArray(data.depositEntries) ? data.depositEntries : [],
            },
          })
        }
      })
      .catch(() => {})
  }, [])

  return <DealerContext.Provider value={state}>{children}</DealerContext.Provider>
}

export function useDealer() {
  return useContext(DealerContext)
}
