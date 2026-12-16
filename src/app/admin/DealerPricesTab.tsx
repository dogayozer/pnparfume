'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, Save, RotateCcw, Users, UserPlus, Sparkles, Plus, Trash2, Calculator, Package, Megaphone, Wallet, Upload } from 'lucide-react'
import {
  computeDealerPrice,
  DEALER_TIER_META,
  DEFAULT_DEALER_TIER,
  normalizeDealerTier,
  summarizeDealerDeposits,
  type DealerCampaign,
  type DealerDepositEntry,
  type DealerLedgerStatus,
  type DealerLedgerType,
  type DealerMediaCategory,
  type DealerMediaItem,
  type DealerTierKey,
} from '@/lib/dealerPrice'
import { computeCollection } from './CostCalculatorTab'
import type { CostCollection, LaborSettings } from '@/lib/costCalculator'

type AdminFetch = (url: string, options?: RequestInit) => Promise<Response>

interface Props {
  products: any[]
  adminFetch: AdminFetch
  showMsg: (type: 'success' | 'error', text: string) => void
  onDealerPriceSaved: (sku: string, dealerPrice: number | null) => void
}

// Sitenin gerçekte kullandığı satış fiyatı (bkz. urun/[sku]/page.tsx): trendyol ilanı, yoksa maliyet.
const retailOf = (p: any): number =>
  p.marketplaceListings?.find((l: any) => l.platform === 'trendyol')?.price || p.base_cost || 0

const TIER_ORDER: DealerTierKey[] = ['tier1_store', 'tier2_digital', 'tier3_sales_point']
type DealerSubTab = 'overview' | 'dealers' | 'orders' | 'deposits' | 'marketing' | 'prices'

export default function DealerPricesTab({ products, adminFetch, showMsg, onDealerPriceSaved }: Props) {
  const [subTab, setSubTab] = useState<DealerSubTab>('overview')
  const [tierDiscounts, setTierDiscounts] = useState<Record<DealerTierKey, number>>({
    tier1_store: DEALER_TIER_META.tier1_store.defaultDiscount,
    tier2_digital: DEALER_TIER_META.tier2_digital.defaultDiscount,
    tier3_sales_point: DEALER_TIER_META.tier3_sales_point.defaultDiscount,
  })
  const [tierDrafts, setTierDrafts] = useState<Record<DealerTierKey, string>>({
    tier1_store: String(DEALER_TIER_META.tier1_store.defaultDiscount),
    tier2_digital: String(DEALER_TIER_META.tier2_digital.defaultDiscount),
    tier3_sales_point: String(DEALER_TIER_META.tier3_sales_point.defaultDiscount),
  })
  const [previewTier, setPreviewTier] = useState<DealerTierKey>(DEFAULT_DEALER_TIER)
  const [minQtyDraft, setMinQtyDraft] = useState('10')
  const [minAmountDraft, setMinAmountDraft] = useState('4000')
  const [customers, setCustomers] = useState<any[]>([])
  const [dealerOrders, setDealerOrders] = useState<any[]>([])
  const [dealerSearch, setDealerSearch] = useState('')
  const [search, setSearch] = useState('')
  const [seriesFilter, setSeriesFilter] = useState<'all' | 'pn' | 'pien' | 'intense' | 'creative' | 'luxury'>('all')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)

  // Koleksiyon / Ürün Grubu Maliyet Referansı (KDV Dahil)
  const [costCollections, setCostCollections] = useState<CostCollection[]>([])
  const [costLabor, setCostLabor] = useState<LaborSettings | null>(null)
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('')

  // Bayiye Özel Kampanyalar
  const [campaigns, setCampaigns] = useState<DealerCampaign[]>([])
  const [newCampaign, setNewCampaign] = useState({
    title: '',
    targetTier: 'all' as 'all' | DealerTierKey,
    minQty: '',
    minAmountTL: '',
    extraDiscountPct: '',
    description: '',
  })

  // Bayi Bülten, Kampanya & Reklam Araçları
  const [mediaItems, setMediaItems] = useState<DealerMediaItem[]>([])
  const [newMedia, setNewMedia] = useState({
    category: 'ad_tool' as DealerMediaCategory,
    title: '',
    fileUrl: '',
    fileType: 'Görsel / Banner',
    targetTier: 'all' as 'all' | DealerTierKey,
    description: '',
  })

  // Bayi Teminat & İade Yönetimi
  const [depositEntries, setDepositEntries] = useState<DealerDepositEntry[]>([])
  const [newDeposit, setNewDeposit] = useState({
    customerId: '',
    type: 'deposit_in' as DealerLedgerType,
    amountTL: '',
    status: 'active' as DealerLedgerStatus,
    description: '',
  })

  const percent = tierDiscounts[previewTier]

  useEffect(() => {
    adminFetch('/api/admin/scenarios')
      .then(res => (res.ok ? res.json() : []))
      .then((rules: any[]) => {
        if (!Array.isArray(rules)) return
        const byKey = new Map(rules.map(r => [r.rule_key, r.rule_value]))
        const next: Record<DealerTierKey, number> = {
          tier1_store: Number(byKey.get(DEALER_TIER_META.tier1_store.ruleKey) ?? DEALER_TIER_META.tier1_store.defaultDiscount),
          tier2_digital: Number(byKey.get(DEALER_TIER_META.tier2_digital.ruleKey) ?? DEALER_TIER_META.tier2_digital.defaultDiscount),
          tier3_sales_point: Number(
            byKey.get(DEALER_TIER_META.tier3_sales_point.ruleKey) ??
            byKey.get('DEALER_DISCOUNT_PERCENT') ??
            DEALER_TIER_META.tier3_sales_point.defaultDiscount
          ),
        }
        setTierDiscounts(next)
        setTierDrafts({
          tier1_store: String(next.tier1_store),
          tier2_digital: String(next.tier2_digital),
          tier3_sales_point: String(next.tier3_sales_point),
        })
        if (byKey.has('DEALER_FREE_SHIPPING_MIN_QTY')) setMinQtyDraft(String(byKey.get('DEALER_FREE_SHIPPING_MIN_QTY')))
        if (byKey.has('DEALER_FREE_SHIPPING_MIN_AMOUNT')) setMinAmountDraft(String(byKey.get('DEALER_FREE_SHIPPING_MIN_AMOUNT')))
      })
      .catch(() => {})

    adminFetch('/api/admin/customers')
      .then(res => (res.ok ? res.json() : []))
      .then((list: any[]) => {
        if (Array.isArray(list)) setCustomers(list)
      })
      .catch(() => {})

    adminFetch('/api/admin/cost-collections')
      .then(res => (res.ok ? res.json() : null))
      .then((data: any) => {
        if (data?.collections?.length) {
          setCostCollections(data.collections)
          setCostLabor(data.labor || null)
          setSelectedCollectionId(data.collections[0].id)
        }
      })
      .catch(() => {})

    adminFetch('/api/admin/dealer-campaigns')
      .then(res => (res.ok ? res.json() : []))
      .then((list: any[]) => {
        if (Array.isArray(list)) setCampaigns(list)
      })
      .catch(() => {})

    adminFetch('/api/admin/dealer-orders')
      .then(res => (res.ok ? res.json() : []))
      .then((list: any[]) => {
        if (Array.isArray(list)) setDealerOrders(list)
      })
      .catch(() => {})

    adminFetch('/api/admin/dealer-media')
      .then(res => (res.ok ? res.json() : []))
      .then((list: any[]) => {
        if (Array.isArray(list)) setMediaItems(list)
      })
      .catch(() => {})

    adminFetch('/api/admin/dealer-deposits')
      .then(res => (res.ok ? res.json() : []))
      .then((list: any[]) => {
        if (Array.isArray(list)) setDepositEntries(list)
      })
      .catch(() => {})
  }, [adminFetch])

  const saveAllTiers = async () => {
    const parsed: Record<DealerTierKey, number> = {
      tier1_store: parseFloat(tierDrafts.tier1_store),
      tier2_digital: parseFloat(tierDrafts.tier2_digital),
      tier3_sales_point: parseFloat(tierDrafts.tier3_sales_point),
    }
    for (const k of TIER_ORDER) {
      if (isNaN(parsed[k]) || parsed[k] < 0 || parsed[k] >= 100) {
        showMsg('error', `${DEALER_TIER_META[k].label} iskontosu 0 ile 99 arasında olmalı.`)
        return
      }
    }
    const minQty = parseInt(minQtyDraft, 10)
    const minAmount = parseFloat(minAmountDraft)
    if (isNaN(minQty) || minQty < 0 || isNaN(minAmount) || minAmount < 0) {
      showMsg('error', 'Kargo baremleri 0 veya pozitif sayı olmalı.')
      return
    }
    setSaving('percent')
    try {
      await Promise.all([
        ...TIER_ORDER.map(k =>
          adminFetch('/api/admin/scenarios', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rule_key: DEALER_TIER_META[k].ruleKey, rule_value: parsed[k] })
          })
        ),
        adminFetch('/api/admin/scenarios', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rule_key: 'DEALER_DISCOUNT_PERCENT', rule_value: parsed.tier3_sales_point })
        }),
        adminFetch('/api/admin/scenarios', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rule_key: 'DEALER_FREE_SHIPPING_MIN_QTY', rule_value: minQty })
        }),
        adminFetch('/api/admin/scenarios', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rule_key: 'DEALER_FREE_SHIPPING_MIN_AMOUNT', rule_value: minAmount })
        }),
      ])
      setTierDiscounts(parsed)
      showMsg('success', 'Bayi iskonto oranları ve kargo baremleri kaydedildi.')
    } catch {
      showMsg('error', 'İskonto oranları kaydedilemedi.')
    } finally {
      setSaving(null)
    }
  }

  const updateCustomerDealer = async (customerId: string, is_dealer: boolean, dealer_tier: DealerTierKey = DEFAULT_DEALER_TIER) => {
    setSaving(`cust_${customerId}`)
    try {
      const res = await adminFetch('/api/admin/customers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId, is_dealer, dealer_tier })
      })
      if (!res.ok) throw new Error()
      setCustomers(prev => prev.map(c => c.id === customerId ? { ...c, is_dealer, dealer_tier } : c))
      showMsg('success', is_dealer ? `Bayi statüsü güncellendi (${DEALER_TIER_META[dealer_tier].label}).` : 'Bayi statüsü kaldırıldı.')
    } catch {
      showMsg('error', 'Bayi statüsü güncellenemedi.')
    } finally {
      setSaving(null)
    }
  }

  const saveDealerPrice = async (sku: string, value: number | null) => {
    setSaving(sku)
    try {
      const res = await adminFetch('/api/admin/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku, dealer_price: value })
      })
      if (!res.ok) throw new Error()
      onDealerPriceSaved(sku, value)
      setDrafts(prev => {
        const next = { ...prev }
        delete next[sku]
        return next
      })
      showMsg('success', value ? `PN ${sku} bayi fiyatı ${value} TL olarak kaydedildi.` : `PN ${sku} varsayılan bayi fiyatına döndü.`)
    } catch {
      showMsg('error', 'Bayi fiyatı kaydedilemedi.')
    } finally {
      setSaving(null)
    }
  }

  const saveCampaigns = async (nextList: DealerCampaign[]) => {
    setSaving('campaigns')
    try {
      const res = await adminFetch('/api/admin/dealer-campaigns', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaigns: nextList }),
      })
      if (!res.ok) throw new Error()
      setCampaigns(nextList)
      showMsg('success', 'Bayi kampanyaları güncellendi.')
    } catch {
      showMsg('error', 'Kampanyalar kaydedilemedi.')
    } finally {
      setSaving(null)
    }
  }

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCampaign.title.trim()) {
      showMsg('error', 'Kampanya başlığı zorunludur.')
      return
    }
    const item: DealerCampaign = {
      id: 'dc_' + Date.now(),
      title: newCampaign.title.trim(),
      targetTier: newCampaign.targetTier,
      minQty: newCampaign.minQty ? Number(newCampaign.minQty) : null,
      minAmountTL: newCampaign.minAmountTL ? Number(newCampaign.minAmountTL) : null,
      extraDiscountPct: newCampaign.extraDiscountPct ? Number(newCampaign.extraDiscountPct) : null,
      description: newCampaign.description.trim() || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    await saveCampaigns([item, ...campaigns])
    setNewCampaign({ title: '', targetTier: 'all', minQty: '', minAmountTL: '', extraDiscountPct: '', description: '' })
  }

  const saveMediaItems = async (nextList: DealerMediaItem[]) => {
    setSaving('media')
    try {
      const res = await adminFetch('/api/admin/dealer-media', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: nextList }),
      })
      if (!res.ok) throw new Error()
      setMediaItems(nextList)
      showMsg('success', 'Bayi bülten ve reklam araçları güncellendi.')
    } catch {
      showMsg('error', 'İçerikler kaydedilemedi.')
    } finally {
      setSaving(null)
    }
  }

  const [uploadingMedia, setUploadingMedia] = useState(false)

  const handleMediaFileUpload = async (file: File) => {
    setUploadingMedia(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await adminFetch('/api/admin/dealer-media/upload', {
        method: 'POST',
        body: fd,
      })
      const data = await res.json()
      if (!res.ok || !data?.url) throw new Error(data?.error || 'Dosya yüklenemedi')

      const lower = file.name.toLowerCase()
      const detectedType = lower.endsWith('.pdf')
        ? 'PDF Katalog'
        : /\.(mp4|mov|webm|m4v)$/.test(lower)
          ? 'Video / Reels'
          : /\.(png|jpe?g|webp|gif|svg)$/.test(lower)
            ? 'Görsel / Banner'
            : newMedia.fileType

      setNewMedia(p => ({
        ...p,
        fileUrl: data.url,
        fileType: detectedType,
        title: p.title.trim() ? p.title : file.name.replace(/\.[^.]+$/, ''),
      }))
      showMsg('success', `"${file.name}" yüklendi.`)
    } catch (err: any) {
      showMsg('error', err?.message || 'Dosya yüklenemedi.')
    } finally {
      setUploadingMedia(false)
    }
  }

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMedia.title.trim() || !newMedia.fileUrl.trim()) {
      showMsg('error', 'Başlık ve dosya / indirme URL adresi zorunludur.')
      return
    }
    const item: DealerMediaItem = {
      id: 'dm_' + Date.now(),
      category: newMedia.category,
      title: newMedia.title.trim(),
      fileUrl: newMedia.fileUrl.trim(),
      fileType: newMedia.fileType,
      targetTier: newMedia.targetTier,
      description: newMedia.description.trim() || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    await saveMediaItems([item, ...mediaItems])
    setNewMedia({ category: 'ad_tool', title: '', fileUrl: '', fileType: 'Görsel / Banner', targetTier: 'all', description: '' })
  }

  const saveDeposits = async (nextList: DealerDepositEntry[]) => {
    setSaving('deposits')
    try {
      const res = await adminFetch('/api/admin/dealer-deposits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: nextList }),
      })
      if (!res.ok) throw new Error()
      setDepositEntries(nextList)
      showMsg('success', 'Bayi teminat ve iade kayıtları güncellendi.')
    } catch {
      showMsg('error', 'Teminat kayıtları kaydedilemedi.')
    } finally {
      setSaving(null)
    }
  }

  const handleAddDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseFloat(newDeposit.amountTL)
    if (!newDeposit.customerId || isNaN(amount) || amount <= 0) {
      showMsg('error', 'Bayi seçimi ve geçerli bir TL tutarı zorunludur.')
      return
    }
    const cust = customers.find(c => c.id === newDeposit.customerId)
    const entry: DealerDepositEntry = {
      id: 'dep_' + Date.now(),
      customerId: newDeposit.customerId,
      customerName: cust?.name || cust?.email || '-',
      customerEmail: cust?.email,
      type: newDeposit.type,
      amountTL: amount,
      status: newDeposit.type === 'overcharge_refund' && newDeposit.status === 'active' ? 'pending_refund' : newDeposit.status,
      description: newDeposit.description.trim() || undefined,
      createdBy: 'admin',
      createdAt: new Date().toISOString(),
    }
    await saveDeposits([entry, ...depositEntries])
    setNewDeposit({ customerId: '', type: 'deposit_in', amountTL: '', status: 'active', description: '' })
  }

  const collectionCostList = useMemo(() => {
    if (!costLabor || costCollections.length === 0) return []
    return costCollections.map(col => {
      const calc = computeCollection(col, costLabor)
      const kdvRate = col.costKdvOrani ?? 20
      const costExclVatTL = calc.totalCostTL
      const kdvTL = costExclVatTL * (kdvRate / 100)
      const costInclVatTL = costExclVatTL + kdvTL
      return { col, costExclVatTL, kdvRate, kdvTL, costInclVatTL }
    })
  }, [costCollections, costLabor])

  const selectedCollectionCost = useMemo(() => {
    if (collectionCostList.length === 0) return null
    return collectionCostList.find(x => x.col.id === selectedCollectionId) || collectionCostList[0]
  }, [collectionCostList, selectedCollectionId])

  const matchCollectionForSku = (sku: string) => {
    if (collectionCostList.length === 0) return null
    const findBy = (id: string, namePart: string) =>
      collectionCostList.find(x => x.col.id === id) ||
      collectionCostList.find(x => x.col.name.toUpperCase().includes(namePart))
    if (/^Pien LUX/i.test(sku)) return findBy('nis100', 'NİŞ') || findBy('nis100', 'LUX')
    if (/^Pien Intense/i.test(sku)) return findBy('intens', 'INTENS')
    if (/^Pien /i.test(sku)) return findBy('pien', 'PİEN') || findBy('pien', 'PIEN')
    if (/^CS-/i.test(sku)) return findBy('creative', 'CREAT')
    if (/^[MW][ 0-9]/i.test(sku)) return findBy('pn', 'PN')
    return null
  }

  const dealerCustomers = customers.filter(c => c.is_dealer)
  const nonDealerMatches = dealerSearch.trim()
    ? customers.filter(c =>
        !c.is_dealer &&
        ((c.name || '').toLowerCase().includes(dealerSearch.toLowerCase()) ||
          (c.email || '').toLowerCase().includes(dealerSearch.toLowerCase()) ||
          (c.phone || '').includes(dealerSearch.trim()))
      ).slice(0, 6)
    : []

  const q = search.toLowerCase()
  const rows = products.filter((p: any) => {
    if (p.publish_status === 'DRAFT') return false
    if (seriesFilter === 'pn' && !/^[MW][ 0-9]/i.test(p.sku)) return false
    if (seriesFilter === 'pien' && (!/^Pien /i.test(p.sku) || /^Pien (Intense|LUX)/i.test(p.sku))) return false
    if (seriesFilter === 'intense' && !/^Pien Intense/i.test(p.sku)) return false
    if (seriesFilter === 'creative' && !/^CS-/i.test(p.sku)) return false
    if (seriesFilter === 'luxury' && !/^Pien LUX/i.test(p.sku)) return false
    if (!q) return true
    return p.sku.toLowerCase().includes(q) || (p.seo_name || p.original_name || '').toLowerCase().includes(q)
  })

  const pendingRefundCount = depositEntries.filter(d => d.status === 'pending_refund').length

  return (
    <div className="space-y-4">
      {/* Modern Alt Menü Çubuğu */}
      <div className="bg-white p-2 rounded-2xl border border-gray-200 shadow-sm flex flex-wrap items-center gap-1.5">
        {[
          { k: 'overview' as const, l: 'Sınıflar, Kargo & Maliyet', icon: Calculator },
          { k: 'dealers' as const, l: `Bayiler (${dealerCustomers.length})`, icon: Users },
          { k: 'orders' as const, l: `Sipariş Hareketleri (${dealerOrders.length})`, icon: Package },
          { k: 'deposits' as const, l: 'Teminat & İadeler', icon: Wallet, badge: pendingRefundCount },
          { k: 'marketing' as const, l: `Kampanya & Bültenler (${campaigns.length + mediaItems.length})`, icon: Megaphone },
          { k: 'prices' as const, l: 'Bayi Ürün Fiyatları', icon: Sparkles },
        ].map(tab => {
          const Icon = tab.icon
          const active = subTab === tab.k
          return (
            <button
              key={tab.k}
              type="button"
              onClick={() => setSubTab(tab.k)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-2 ${
                active
                  ? 'bg-gray-900 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Icon size={14} />
              <span>{tab.l}</span>
              {tab.badge ? (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${active ? 'bg-amber-400 text-gray-900' : 'bg-amber-100 text-amber-800'}`}>
                  {tab.badge}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      {subTab === 'overview' && (
      <>
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-900 mb-1">Bayi Sınıfları & İskonto Oranları</h3>
            <p className="text-xs text-gray-500">
              Bayi statüsü verildiğinde varsayılan olarak <strong>3. Sınıf Satış Noktası (%40 iskonto)</strong> atanır. Bayi fiyatı hiçbir zaman ürün maliyetinin altına inmez.
            </p>
          </div>
          <button
            onClick={saveAllTiers}
            disabled={saving === 'percent'}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 self-start md:self-auto"
          >
            <Save size={14} /> İskontoları Kaydet
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TIER_ORDER.map(tierKey => {
            const meta = DEALER_TIER_META[tierKey]
            const isDefault = tierKey === DEFAULT_DEALER_TIER
            const isPreview = previewTier === tierKey
            return (
              <div
                key={tierKey}
                onClick={() => setPreviewTier(tierKey)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${isPreview ? 'border-indigo-500 bg-indigo-50/50' : 'border-gray-200 bg-gray-50/50 hover:bg-gray-50'}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-gray-900">{meta.label}</span>
                  {isDefault && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      Varsayılan
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={tierDrafts[tierKey]}
                    onChange={e => setTierDrafts(prev => ({ ...prev, [tierKey]: e.target.value }))}
                    className="w-24 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-bold text-gray-900"
                  />
                  <span className="text-xs font-semibold text-gray-500">% iskonto</span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="border-t border-gray-100 pt-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Bayi Ücretsiz Kargo Baremleri</h4>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Sepetteki toplam ürün adedi <strong>veya</strong> sepet tutarı aşağıdaki baremlerden birini geçtiğinde bayiye kargo ücretsiz olur.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">Min. Ürün Adedi</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={minQtyDraft}
                    onChange={e => setMinQtyDraft(e.target.value)}
                    className="w-20 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-bold text-gray-900"
                  />
                  <span className="text-xs text-gray-500">adet</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">Min. Sepet Tutarı</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={minAmountDraft}
                    onChange={e => setMinAmountDraft(e.target.value)}
                    className="w-28 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-bold text-gray-900"
                  />
                  <span className="text-xs text-gray-500">TL</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ürün Grubu / Koleksiyon KDV Dahil Maliyet Referansı */}
      {selectedCollectionCost && (
        <div className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calculator size={17} className="text-indigo-600" />
              <div>
                <h4 className="font-semibold text-gray-900 text-sm">Ürün Grubu Maliyet Referansı (KDV Dahil)</h4>
                <p className="text-[11px] text-gray-500">İskonto verirken KDV dahil maliyeti buradan anlık görün.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {costCollections.map(col => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedCollectionId(col.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${selectedCollectionCost.col.id === col.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'}`}
                >
                  {col.name} ({col.ml} ml)
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
              <div className="text-[11px] text-gray-500">Maliyet (KDV Hariç)</div>
              <div className="text-base font-bold text-gray-800 mt-0.5">₺{selectedCollectionCost.costExclVatTL.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-[11px] text-amber-800 font-semibold">Maliyet (%{selectedCollectionCost.kdvRate} KDV Dahil)</div>
              <div className="text-base font-bold text-amber-950 mt-0.5">₺{selectedCollectionCost.costInclVatTL.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}</div>
            </div>
            {TIER_ORDER.map(tk => {
              const disc = tierDiscounts[tk]
              const retail = selectedCollectionCost.col.satisFiyati || 0
              const dealerSell = Math.round(retail * (1 - disc / 100))
              const netVsVatCost = dealerSell - selectedCollectionCost.costInclVatTL
              return (
                <div key={tk} className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200">
                  <div className="text-[11px] text-indigo-800 font-semibold truncate">{DEALER_TIER_META[tk].shortLabel} (%{disc})</div>
                  <div className="text-base font-bold text-indigo-950 mt-0.5">₺{dealerSell.toLocaleString('tr-TR')}</div>
                  <div className={`text-[10px] font-semibold mt-0.5 ${netVsVatCost >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    KDV dahil kâr: {netVsVatCost >= 0 ? '+' : ''}₺{netVsVatCost.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Bayiye Özel Kampanya Tanımları */}
      </>
      )}

      {subTab === 'marketing' && (
      <>
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-amber-600" />
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">Bayiye Özel Kampanya Tanımları ({campaigns.length})</h4>
            <p className="text-[11px] text-gray-500">Aktif kampanyalar bayilerin hesap yönetimindeki &quot;Bayinin Çalışma Koşulları&quot; sekmesinde görünür.</p>
          </div>
        </div>

        <form onSubmit={handleAddCampaign} className="grid grid-cols-1 md:grid-cols-6 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
          <input
            type="text"
            placeholder="Kampanya başlığı (ör. 20+ Adet Ek %5)"
            value={newCampaign.title}
            onChange={e => setNewCampaign(p => ({ ...p, title: e.target.value }))}
            className="md:col-span-2 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <select
            value={newCampaign.targetTier}
            onChange={e => setNewCampaign(p => ({ ...p, targetTier: e.target.value as 'all' | DealerTierKey }))}
            className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold"
          >
            <option value="all">Tüm Bayi Sınıfları</option>
            {TIER_ORDER.map(k => (
              <option key={k} value={k}>{DEALER_TIER_META[k].label}</option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            placeholder="Min. Adet (ops.)"
            value={newCampaign.minQty}
            onChange={e => setNewCampaign(p => ({ ...p, minQty: e.target.value }))}
            className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            type="number"
            min={0}
            placeholder="Ek İskonto % (ops.)"
            value={newCampaign.extraDiscountPct}
            onChange={e => setNewCampaign(p => ({ ...p, extraDiscountPct: e.target.value }))}
            className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            disabled={saving === 'campaigns'}
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <Plus size={14} /> Kampanya Ekle
          </button>
          <input
            type="number"
            min={0}
            placeholder="Min. Sepet TL (ops.)"
            value={newCampaign.minAmountTL}
            onChange={e => setNewCampaign(p => ({ ...p, minAmountTL: e.target.value }))}
            className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            placeholder="Kampanya açıklaması / koşulu (ops.)"
            value={newCampaign.description}
            onChange={e => setNewCampaign(p => ({ ...p, description: e.target.value }))}
            className="md:col-span-5 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
        </form>

        {campaigns.length > 0 && (
          <div className="space-y-2">
            {campaigns.map(cp => (
              <div key={cp.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-gray-200 bg-white">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-xs text-gray-900">{cp.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                      {cp.targetTier === 'all' ? 'Tüm Bayiler' : DEALER_TIER_META[cp.targetTier]?.label}
                    </span>
                    {cp.extraDiscountPct ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">+{cp.extraDiscountPct}% İskonto</span>
                    ) : null}
                    {cp.minQty ? <span className="text-[10px] text-gray-500">Min {cp.minQty} adet</span> : null}
                    {cp.minAmountTL ? <span className="text-[10px] text-gray-500">Min {cp.minAmountTL.toLocaleString('tr-TR')} TL</span> : null}
                  </div>
                  {cp.description && <p className="text-[11px] text-gray-500">{cp.description}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={saving === 'campaigns'}
                    onClick={() => saveCampaigns(campaigns.map(x => x.id === cp.id ? { ...x, isActive: !x.isActive } : x))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${cp.isActive ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-gray-100 border-gray-200 text-gray-500'}`}
                  >
                    {cp.isActive ? 'Aktif' : 'Pasif'}
                  </button>
                  <button
                    type="button"
                    disabled={saving === 'campaigns'}
                    onClick={() => saveCampaigns(campaigns.filter(x => x.id !== cp.id))}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Kampanyayı Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bayi Bülten, Kampanya & Reklam Araçları Yönetimi */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone size={16} className="text-indigo-600" />
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">Bayi Bülten, Kampanya &amp; Reklam Araçları ({mediaItems.length})</h4>
            <p className="text-[11px] text-gray-500">Merkez duyuruları, ürün tanıtım PDF&apos;leri, afiş ve reklam görsellerini buradan yayınlayın; bayiler hesaplarından indirsin.</p>
          </div>
        </div>

        <form onSubmit={handleAddMedia} className="grid grid-cols-1 md:grid-cols-6 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
          <select
            value={newMedia.category}
            onChange={e => setNewMedia(p => ({ ...p, category: e.target.value as DealerMediaCategory }))}
            className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold"
          >
            <option value="bulletin">Bülten</option>
            <option value="campaign">Kampanya Duyurusu</option>
            <option value="ad_tool">Reklam Aracı</option>
          </select>
          <input
            type="text"
            placeholder="Başlık (ör. Kış Koleksiyonu Reels Kiti)"
            value={newMedia.title}
            onChange={e => setNewMedia(p => ({ ...p, title: e.target.value }))}
            className="md:col-span-2 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <select
            value={newMedia.fileType}
            onChange={e => setNewMedia(p => ({ ...p, fileType: e.target.value }))}
            className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="Görsel / Banner">Görsel / Banner</option>
            <option value="Video / Reels">Video / Reels</option>
            <option value="PDF Katalog">PDF Katalog</option>
            <option value="Sunum / Metin">Sunum / Metin</option>
          </select>
          <select
            value={newMedia.targetTier}
            onChange={e => setNewMedia(p => ({ ...p, targetTier: e.target.value as 'all' | DealerTierKey }))}
            className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold"
          >
            <option value="all">Tüm Bayiler</option>
            {TIER_ORDER.map(k => (
              <option key={k} value={k}>{DEALER_TIER_META[k].label}</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={saving === 'media'}
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <Plus size={14} /> Yayınla
          </button>
          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="text"
              placeholder="Dosya / İndirme Linki (veya sağdan dosya yükleyin)"
              value={newMedia.fileUrl}
              onChange={e => setNewMedia(p => ({ ...p, fileUrl: e.target.value }))}
              className="flex-1 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <label className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${uploadingMedia ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-wait' : 'bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50'}`}>
              <Upload size={13} />
              <span>{uploadingMedia ? 'Yükleniyor...' : 'Dosya Yükle'}</span>
              <input
                type="file"
                disabled={uploadingMedia}
                accept="image/*,.pdf,video/*,.zip,.pptx,.docx,.xlsx"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0]
                  if (f) handleMediaFileUpload(f)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          <input
            type="text"
            placeholder="Kısa açıklama / kullanım notu (ops.)"
            value={newMedia.description}
            onChange={e => setNewMedia(p => ({ ...p, description: e.target.value }))}
            className="md:col-span-3 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
        </form>

        {mediaItems.length > 0 && (
          <div className="space-y-2">
            {mediaItems.map(item => {
              const catLabel = item.category === 'bulletin' ? 'Bülten' : item.category === 'campaign' ? 'Kampanya' : 'Reklam Aracı'
              const catCls =
                item.category === 'bulletin' ? 'bg-blue-50 text-blue-700'
                : item.category === 'campaign' ? 'bg-amber-50 text-amber-800'
                : 'bg-purple-50 text-purple-700'
              return (
                <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-gray-200 bg-white">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${catCls}`}>{catLabel}</span>
                      <span className="font-semibold text-xs text-gray-900">{item.title}</span>
                      {item.fileType && <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{item.fileType}</span>}
                      <span className="text-[10px] text-indigo-600 font-medium">
                        {item.targetTier === 'all' ? 'Tüm Bayiler' : DEALER_TIER_META[item.targetTier]?.shortLabel}
                      </span>
                    </div>
                    {item.description && <p className="text-[11px] text-gray-500">{item.description}</p>}
                    <a href={item.fileUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-indigo-600 hover:underline truncate block">
                      {item.fileUrl}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={saving === 'media'}
                      onClick={() => saveMediaItems(mediaItems.map(x => x.id === item.id ? { ...x, isActive: !x.isActive } : x))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${item.isActive ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-gray-100 border-gray-200 text-gray-500'}`}
                    >
                      {item.isActive ? 'Yayında' : 'Gizli'}
                    </button>
                    <button
                      type="button"
                      disabled={saving === 'media'}
                      onClick={() => saveMediaItems(mediaItems.filter(x => x.id !== item.id))}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Sil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bayi Teminat, Ön Ödeme & Fazla Çekim İade Yönetimi */}
      </>
      )}

      {subTab === 'deposits' && (() => {
        const depSummary = summarizeDealerDeposits(depositEntries)
        return (
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet size={16} className="text-emerald-600" />
                <div>
                  <h4 className="font-semibold text-gray-900 text-sm">Bayi Teminat, Ön Ödeme &amp; Fazla Çekim İade Yönetimi</h4>
                  <p className="text-[11px] text-gray-500">Bayilerin ön ödemelerini, teminat bakiyelerini ve fazla çekilen kredi kartı iade taleplerini buradan yönetin.</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                  Aktif Teminat: ₺{depSummary.activeDeposit.toLocaleString('tr-TR')}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                  İade Bekleyen: ₺{depSummary.pendingRefund.toLocaleString('tr-TR')}
                </span>
              </div>
            </div>

            <form onSubmit={handleAddDeposit} className="grid grid-cols-1 md:grid-cols-6 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <select
                value={newDeposit.customerId}
                onChange={e => setNewDeposit(p => ({ ...p, customerId: e.target.value }))}
                className="md:col-span-2 bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold"
              >
                <option value="">Bayi Seçin...</option>
                {dealerCustomers.map(c => (
                  <option key={c.id} value={c.id}>{c.name || c.email} ({c.email})</option>
                ))}
              </select>
              <select
                value={newDeposit.type}
                onChange={e => {
                  const t = e.target.value as DealerLedgerType
                  setNewDeposit(p => ({
                    ...p,
                    type: t,
                    status: t === 'overcharge_refund' ? 'pending_refund' : t === 'deposit_deduct' ? 'settled' : 'active',
                  }))
                }}
                className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-semibold"
              >
                <option value="deposit_in">Ön Ödeme / Teminat (+)</option>
                <option value="overcharge_refund">Fazla Kart Çekimi İadesi</option>
                <option value="deposit_deduct">Cari Mahsup / Kesinti (-)</option>
              </select>
              <input
                type="number"
                step="any"
                min={0}
                placeholder="Tutar (TL)"
                value={newDeposit.amountTL}
                onChange={e => setNewDeposit(p => ({ ...p, amountTL: e.target.value }))}
                className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <select
                value={newDeposit.status}
                onChange={e => setNewDeposit(p => ({ ...p, status: e.target.value as DealerLedgerStatus }))}
                className="bg-white border border-gray-200 rounded-lg px-2 py-1.5 text-xs"
              >
                <option value="active">Aktif / Cari</option>
                <option value="pending_refund">İade Bekliyor</option>
                <option value="refunded">İade Edildi</option>
                <option value="settled">Mahsup Edildi</option>
              </select>
              <button
                type="submit"
                disabled={saving === 'deposits'}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Plus size={14} /> Kayıt Ekle
              </button>
              <input
                type="text"
                placeholder="Açıklama / Sipariş No / Dekont Notu (ops.)"
                value={newDeposit.description}
                onChange={e => setNewDeposit(p => ({ ...p, description: e.target.value }))}
                className="md:col-span-6 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </form>

            {depositEntries.length === 0 ? (
              <div className="text-xs text-gray-400 py-2">Henüz teminat veya fazla çekim iade kaydı yok.</div>
            ) : (
              <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-[11px] text-gray-500 uppercase">
                      <th className="px-3 py-2">Bayi</th>
                      <th className="px-3 py-2">İşlem Türü</th>
                      <th className="px-3 py-2">Açıklama</th>
                      <th className="px-3 py-2 text-right">Tutar</th>
                      <th className="px-3 py-2">Durum</th>
                      <th className="px-3 py-2 text-right">Tarih / Sil</th>
                    </tr>
                  </thead>
                  <tbody>
                    {depositEntries.map(dep => {
                      const typeLabel =
                        dep.type === 'deposit_in' ? 'Ön Ödeme / Teminat'
                        : dep.type === 'overcharge_refund' ? 'Fazla Kart Çekimi İadesi'
                        : 'Cari Mahsup'
                      const typeCls =
                        dep.type === 'deposit_in' ? 'bg-emerald-50 text-emerald-700'
                        : dep.type === 'overcharge_refund' ? 'bg-amber-50 text-amber-800'
                        : 'bg-gray-100 text-gray-700'
                      return (
                        <tr key={dep.id} className="border-b border-gray-100 last:border-0">
                          <td className="px-3 py-2 font-semibold text-gray-900">
                            {dep.customerName || dep.customerEmail || '-'}
                            {dep.createdBy === 'dealer' && (
                              <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">Bayi Talebi</span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${typeCls}`}>{typeLabel}</span>
                          </td>
                          <td className="px-3 py-2 text-gray-600 max-w-[220px] truncate">{dep.description || '-'}</td>
                          <td className="px-3 py-2 text-right font-bold text-gray-900">
                            {dep.type === 'deposit_deduct' ? '-' : '+'}₺{Number(dep.amountTL || 0).toLocaleString('tr-TR')}
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={dep.status}
                              disabled={saving === 'deposits'}
                              onChange={e => saveDeposits(depositEntries.map(x => x.id === dep.id ? { ...x, status: e.target.value as DealerLedgerStatus } : x))}
                              className="bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-[11px] font-semibold"
                            >
                              <option value="active">Aktif / Cari</option>
                              <option value="pending_refund">İade Bekliyor</option>
                              <option value="refunded">İade Edildi</option>
                              <option value="settled">Mahsup Edildi</option>
                            </select>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="inline-flex items-center gap-2">
                              <span className="text-gray-400">
                                {new Date(dep.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              </span>
                              <button
                                type="button"
                                disabled={saving === 'deposits'}
                                onClick={() => saveDeposits(depositEntries.filter(x => x.id !== dep.id))}
                                className="p-1 rounded text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                                title="Sil"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      })()}

      {/* Bayi Statü ve Sınıf Yönetimi */}
      {subTab === 'dealers' && (
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-indigo-600" />
            <h4 className="font-semibold text-gray-900 text-sm">Bayi Listesi & Sınıf Yönetimi ({dealerCustomers.length})</h4>
          </div>
          <div className="relative w-full md:w-72">
            <UserPlus size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Üye ara & bayi ekle (ad, e-posta, tel)..."
              value={dealerSearch}
              onChange={e => setDealerSearch(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {nonDealerMatches.length > 0 && (
          <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-2.5 space-y-1.5">
            <div className="text-[11px] font-semibold text-indigo-800">Bayi Statüsü Ver (Varsayılan: 3. Sınıf Satış Noktası - %{tierDiscounts.tier3_sales_point})</div>
            <div className="flex flex-wrap gap-2">
              {nonDealerMatches.map(c => (
                <button
                  key={c.id}
                  disabled={saving === `cust_${c.id}`}
                  onClick={() => { updateCustomerDealer(c.id, true, DEFAULT_DEALER_TIER); setDealerSearch('') }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs text-gray-800 hover:bg-indigo-600 hover:text-white transition-colors"
                >
                  + {c.name || c.email} ({c.email})
                </button>
              ))}
            </div>
          </div>
        )}

        {dealerCustomers.length === 0 ? (
          <div className="text-xs text-gray-400 py-2">Henüz bayi statüsü verilmiş üye yok.</div>
        ) : (
          <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-left text-[11px] text-gray-500 uppercase">
                  <th className="px-3 py-2">Bayi Adı</th>
                  <th className="px-3 py-2">E-posta / Telefon</th>
                  <th className="px-3 py-2">Bayi Sınıfı</th>
                  <th className="px-3 py-2 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {dealerCustomers.map(c => {
                  const tier = normalizeDealerTier(c.dealer_tier)
                  return (
                    <tr key={c.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-2 font-semibold text-gray-900">{c.name || '-'}</td>
                      <td className="px-3 py-2 text-gray-600">{c.email} {c.phone ? `· ${c.phone}` : ''}</td>
                      <td className="px-3 py-2">
                        <select
                          value={tier}
                          disabled={saving === `cust_${c.id}`}
                          onChange={e => updateCustomerDealer(c.id, true, e.target.value as DealerTierKey)}
                          className="bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-lg px-2 py-1 text-xs font-semibold"
                        >
                          {TIER_ORDER.map(k => (
                            <option key={k} value={k}>
                              {DEALER_TIER_META[k].label} (%{tierDiscounts[k]})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          disabled={saving === `cust_${c.id}`}
                          onClick={() => updateCustomerDealer(c.id, false, tier)}
                          className="text-rose-600 hover:underline font-medium disabled:opacity-40"
                        >
                          Bayiliği Kaldır
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {/* Bayi Sipariş Hareketleri */}
      {subTab === 'orders' && (
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package size={16} className="text-indigo-600" />
            <h4 className="font-semibold text-gray-900 text-sm">Bayi Sipariş Hareketleri ({dealerOrders.length})</h4>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
            <span>
              Toplam Ciro:{' '}
              <strong className="text-gray-900">
                ₺{dealerOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + Number(o.totalAmount || 0), 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
              </strong>
            </span>
          </div>
        </div>

        {dealerOrders.length === 0 ? (
          <div className="text-xs text-gray-400 py-2">Henüz bayi siparişi bulunmuyor.</div>
        ) : (
          <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-left text-[11px] text-gray-500 uppercase">
                  <th className="px-3 py-2">Sipariş No</th>
                  <th className="px-3 py-2">Bayi / Sınıf</th>
                  <th className="px-3 py-2">Ürünler</th>
                  <th className="px-3 py-2 text-right">Tutar</th>
                  <th className="px-3 py-2 text-center">Durum</th>
                  <th className="px-3 py-2 text-right">Tarih</th>
                </tr>
              </thead>
              <tbody>
                {dealerOrders.map((o: any) => {
                  const itemsArr = Array.isArray(o.items) ? o.items : []
                  const totalQty = itemsArr.reduce((s: number, it: any) => s + (Number(it?.quantity) || 1), 0)
                  const tierLabel = DEALER_TIER_META[normalizeDealerTier(o.customer?.dealer_tier)]?.shortLabel
                  const statusMap: Record<string, { label: string; cls: string }> = {
                    paid: { label: 'Hazırlanıyor', cls: 'bg-blue-50 text-blue-700' },
                    shipped: { label: 'Kargoda', cls: 'bg-purple-50 text-purple-700' },
                    delivered: { label: 'Teslim Edildi', cls: 'bg-emerald-50 text-emerald-700' },
                    awaiting_transfer: { label: 'Havale Bekliyor', cls: 'bg-amber-50 text-amber-700' },
                    pending: { label: 'Ödeme Bekliyor', cls: 'bg-gray-100 text-gray-600' },
                    cancelled: { label: 'İptal', cls: 'bg-rose-50 text-rose-700' },
                  }
                  const st = statusMap[o.status] || { label: o.status, cls: 'bg-gray-100 text-gray-600' }
                  return (
                    <tr key={o.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-2 font-mono font-bold text-gray-900">{o.orderNumber}</td>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-gray-800">{o.customer?.name || o.customerName || o.customer?.email || '-'}</div>
                        <div className="text-[10px] text-indigo-600 font-medium">{tierLabel}</div>
                      </td>
                      <td className="px-3 py-2 text-gray-600">{totalQty} adet ({itemsArr.length} kalem)</td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-900">
                        ₺{Number(o.totalAmount || 0).toLocaleString('tr-TR')}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="px-3 py-2 text-right text-gray-500">
                        {new Date(o.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      )}

      {subTab === 'prices' && (
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="SKU veya ürün adıyla ara..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          <select
            value={seriesFilter}
            onChange={e => setSeriesFilter(e.target.value as any)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-gray-700"
          >
            <option value="all">Tüm Ürün Grupları</option>
            <option value="pn">PN Serisi (W/M)</option>
            <option value="pien">Pien Serisi</option>
            <option value="intense">Pien Intense</option>
            <option value="creative">Creative (CS-*)</option>
            <option value="luxury">Luxury (Pien LUX)</option>
          </select>
          <div className="text-xs text-gray-600">
            Tablo önizlemesi: <strong className="text-indigo-700">{DEALER_TIER_META[previewTier].label} (%{percent})</strong>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wider">
                <th className="px-3 py-2">SKU</th>
                <th className="px-3 py-2">Ürün</th>
                <th className="px-3 py-2 text-right">Satış Fiyatı</th>
                <th className="px-3 py-2 text-right">Maliyet (KDV Dahil)</th>
                <th className="px-3 py-2 text-right">Bayi Fiyatı</th>
                <th className="px-3 py-2">Özel Bayi Fiyatı</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p: any) => {
                const retail = retailOf(p)
                const defaultPrice = computeDealerPrice(retail, null, p.base_cost || 0, percent)
                const effective = computeDealerPrice(retail, p.dealer_price, p.base_cost || 0, percent)
                const draft = drafts[p.sku]
                const draftNum = draft !== undefined ? parseFloat(draft) : NaN
                const margin = retail > 0 ? Math.round((1 - effective / retail) * 100) : 0
                const baseExcl = Number(p.base_cost || 0)
                const baseInclVat = Math.round(baseExcl * 1.2)
                const matchedCol = matchCollectionForSku(p.sku)
                return (
                  <tr key={p.sku} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                    <td className="px-3 py-2 font-mono font-bold text-gray-800">{p.sku}</td>
                    <td className="px-3 py-2 text-gray-600 truncate max-w-[220px]">{p.seo_name || p.original_name}</td>
                    <td className="px-3 py-2 text-right text-gray-700">{retail} TL</td>
                    <td className="px-3 py-2 text-right">
                      {matchedCol ? (
                        <div>
                          <span className="font-semibold text-amber-800">{Math.round(matchedCol.costInclVatTL)} TL</span>
                          <span className="block text-[10px] text-gray-400">
                            {matchedCol.col.name} ({Math.round(matchedCol.costExclVatTL)} TL + %{matchedCol.kdvRate} KDV)
                          </span>
                        </div>
                      ) : baseExcl > 0 ? (
                        <div>
                          <span className="font-semibold text-amber-800">{baseInclVat} TL</span>
                          <span className="block text-[10px] text-gray-400">{baseExcl} TL + %20 KDV</span>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="font-bold text-indigo-700">{effective} TL</span>
                      <span className="block text-[10px] text-gray-400">
                        {p.dealer_price ? 'özel fiyat' : 'varsayılan'} · bayi marjı %{margin}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          placeholder={String(defaultPrice)}
                          value={draft ?? (p.dealer_price ? String(p.dealer_price) : '')}
                          onChange={e => setDrafts(prev => ({ ...prev, [p.sku]: e.target.value }))}
                          className="w-24 bg-gray-50 border border-gray-200 rounded-lg p-1.5 text-xs"
                        />
                        <button
                          onClick={() => saveDealerPrice(p.sku, draftNum > 0 ? draftNum : null)}
                          disabled={saving === p.sku || draft === undefined}
                          title="Kaydet"
                          className="p-1.5 rounded-lg bg-indigo-600 text-white disabled:opacity-30"
                        >
                          <Save size={14} />
                        </button>
                        {p.dealer_price && (
                          <button
                            onClick={() => saveDealerPrice(p.sku, null)}
                            disabled={saving === p.sku}
                            title="Varsayılana döndür"
                            className="p-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                          >
                            <RotateCcw size={14} />
                          </button>
                        )}
                      </div>
                      {draftNum > 0 && draftNum < (p.base_cost || 0) && (
                        <span className="block text-[10px] text-rose-600 mt-1">Maliyetin altında — {Math.ceil(p.base_cost)} TL uygulanır</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  )
}
