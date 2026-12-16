'use client'

import { useEffect, useState } from 'react'
import { Search, Save, RotateCcw, Users, UserPlus } from 'lucide-react'
import {
  computeDealerPrice,
  DEALER_TIER_META,
  DEFAULT_DEALER_TIER,
  normalizeDealerTier,
  type DealerTierKey,
} from '@/lib/dealerPrice'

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

export default function DealerPricesTab({ products, adminFetch, showMsg, onDealerPriceSaved }: Props) {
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
  const [dealerSearch, setDealerSearch] = useState('')
  const [search, setSearch] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)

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
  const rows = products.filter((p: any) =>
    p.publish_status !== 'DRAFT' &&
    (!q || p.sku.toLowerCase().includes(q) || (p.seo_name || p.original_name || '').toLowerCase().includes(q))
  )

  return (
    <div className="space-y-4">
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

      {/* Bayi Statü ve Sınıf Yönetimi */}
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
                <th className="px-3 py-2 text-right">Maliyet</th>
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
                return (
                  <tr key={p.sku} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                    <td className="px-3 py-2 font-mono font-bold text-gray-800">{p.sku}</td>
                    <td className="px-3 py-2 text-gray-600 truncate max-w-[220px]">{p.seo_name || p.original_name}</td>
                    <td className="px-3 py-2 text-right text-gray-700">{retail} TL</td>
                    <td className="px-3 py-2 text-right text-gray-400">{p.base_cost} TL</td>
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
    </div>
  )
}
